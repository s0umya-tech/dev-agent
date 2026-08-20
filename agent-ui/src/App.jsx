import { useEffect, useRef, useState } from 'react'
import './App.css'
import { apiFetch, getToken, setToken } from './api'

const STORAGE_KEY = 'dev-agent-session-id'

function ToolCallBubble({ name, args, result }) {
  const isError = typeof result === 'string' && result.startsWith('Error')
  return (
    <div className="bubble tool-bubble">
      <div className="tool-header">
        <span className="tool-icon">⚙</span>
        <span className="tool-name">{name}</span>
      </div>
      {args?.command && <pre className="tool-command">$ {args.command}</pre>}
      <pre className={`tool-result ${isError ? 'tool-result-error' : ''}`}>{result}</pre>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="bubble agent-bubble typing">
      <span className="dot" />
      <span className="dot" />
      <span className="dot" />
    </div>
  )
}

function TokenGate({ onUnlock, error }) {
  const [value, setValue] = useState('')
  return (
    <div className="token-gate">
      <form
        className="token-card"
        onSubmit={(e) => {
          e.preventDefault()
          if (value.trim()) onUnlock(value.trim())
        }}
      >
        <h2>Access token required</h2>
        <p>Enter the agent access token to start chatting.</p>
        <input
          type="password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Access token"
          autoFocus
        />
        <button type="submit" disabled={!value.trim()}>Unlock</button>
        {error && <p className="token-error">{error}</p>}
      </form>
    </div>
  )
}

export default function App() {
  const [unlocked, setUnlocked] = useState(!!getToken())
  const [authError, setAuthError] = useState(null)
  const [sessionId, setSessionId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const bottomRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    if (!unlocked) return
    const init = async () => {
      const existing = sessionStorage.getItem(STORAGE_KEY)
      if (existing) {
        setSessionId(existing)
        return
      }
      try {
        const res = await apiFetch('/api/session', { method: 'POST' })
        const data = await res.json()
        sessionStorage.setItem(STORAGE_KEY, data.sessionId)
        setSessionId(data.sessionId)
      } catch (err) {
        if (err.unauthorized) {
          setUnlocked(false)
          setAuthError(err.message)
        } else {
          setError('Could not reach the agent server.')
        }
      }
    }
    init()
  }, [unlocked])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const handleUnlock = (token) => {
    setToken(token)
    setAuthError(null)
    setUnlocked(true)
  }

  const send = async () => {
    const text = input.trim()
    if (!text || loading || !sessionId) return

    setMessages((prev) => [...prev, { role: 'user', text }])
    setInput('')
    setLoading(true)
    setError(null)

    try {
      const res = await apiFetch('/api/chat', {
        method: 'POST',
        body: JSON.stringify({ sessionId, message: text }),
      })
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Agent request failed')
      }

      const newMessages = data.events.map((event) =>
        event.type === 'tool_call'
          ? { role: 'tool', name: event.name, args: event.args, result: event.result }
          : { role: 'agent', text: event.text }
      )
      setMessages((prev) => [...prev, ...newMessages])
    } catch (err) {
      if (err.unauthorized) {
        setUnlocked(false)
        setAuthError(err.message)
      } else {
        setError(err.message || 'Something went wrong')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  const handleReset = async () => {
    if (!sessionId) return
    await apiFetch('/api/reset', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    })
    setMessages([])
    setError(null)
  }

  if (!unlocked) {
    return <TokenGate onUnlock={handleUnlock} error={authError} />
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-title">
          <span className="header-badge">DEV</span>
          <h1>Developer Agent</h1>
        </div>
        <button className="reset-button" onClick={handleReset} disabled={!sessionId}>
          New chat
        </button>
      </header>

      <main className="chat-window">
        {messages.length === 0 && !loading && (
          <div className="empty-state">
            <p>Ask me to build, debug, or explain something.</p>
            <p className="empty-hint">e.g. "Create a Node Express server with a /health endpoint"</p>
          </div>
        )}

        {messages.map((msg, i) => {
          if (msg.role === 'user') {
            return (
              <div key={i} className="bubble-row user-row">
                <div className="bubble user-bubble">{msg.text}</div>
              </div>
            )
          }
          if (msg.role === 'tool') {
            return (
              <div key={i} className="bubble-row agent-row">
                <ToolCallBubble name={msg.name} args={msg.args} result={msg.result} />
              </div>
            )
          }
          return (
            <div key={i} className="bubble-row agent-row">
              <div className="bubble agent-bubble">{msg.text}</div>
            </div>
          )
        })}

        {loading && (
          <div className="bubble-row agent-row">
            <TypingIndicator />
          </div>
        )}

        {error && <div className="error-banner">{error}</div>}

        <div ref={bottomRef} />
      </main>

      <footer className="composer">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message the agent..."
          rows={1}
        />
        <button className="send-button" onClick={send} disabled={loading || !input.trim()}>
          Send
        </button>
      </footer>
    </div>
  )
}
