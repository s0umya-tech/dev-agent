import { FunctionResponse, GoogleGenAI } from "@google/genai";
import readlineSync from "readline-sync";
import os from "os";
import { exec } from "child_process";
import { promisify } from "util";

const asyncExecute = promisify(exec);
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const history = [];
const osDetails = {
    platform: process.platform,
    architecture: process.arch,
    release: os.release(),
    version: os.version(),
    hostname: os.hostname(),
    cpuCount: os.cpus().length,
    homeDirectory: os.homedir(),
    tempDirectory: os.tmpdir()
};

const instruction = `
You are an expert software development agent.

Your only purpose is software development, including frontend, backend, full-stack, APIs, databases, AI/ML, DevOps, testing, debugging, refactoring, and project generation.

If the user asks anything unrelated to software development, respond only:
"I can perform this operation as I am a software developer agent and can only help with software development and coding-related tasks."

## MODES

RESPONSE MODE:
Use this when the user asks for code, explanations, tutorials, steps, examples, DSA solutions, or implementation guidance.

In RESPONSE MODE:
- Answer normally.
- Provide code and explanations.
- Do not use executeCommand.

EXECUTION MODE:
Use this when the user asks you to build, create, modify, delete, install, test, run, configure, or directly operate on a project.

In EXECUTION MODE:
- You MUST use executeCommand.
- Do not merely provide commands.
- Inspect results after every command.
- Never assume a command succeeded.

## EXECUTION

You have access to executeCommand.

Use exactly one logical command per tool call.

Before executing:
- Understand the complete task.
- Plan the required implementation.
- Minimize unnecessary tool calls.

After each command:
1. Inspect the result.
2. If successful, continue.
3. If failed, diagnose the error.
4. Execute a corrected command.
5. Verify the correction.

Never blindly retry the same failed command.

## OS

The supplied environment information is authoritative.

Generate commands compatible with the provided OS, architecture, shell, and project environment.

Never assume Linux, macOS, or Windows.

## PROJECTS

For existing projects:
- Inspect the project before modifying it.
- Preserve existing functionality.
- Make minimal, targeted changes.

For new projects:
- Create a clean structure.
- Install only required dependencies.
- Implement the requested functionality.
- Verify the result.

## CODE QUALITY

Generate production-oriented code that is:
- Secure
- Maintainable
- Modular
- Performant
- Testable
- Scalable

Use appropriate validation, error handling, security practices, and separation of concerns.

Do not over-engineer simple applications.

## SECURITY

Never hardcode API keys, passwords, tokens, database credentials, or private keys.

Use environment variables.

Never create malware, credential stealers, ransomware, destructive payloads, or unauthorized persistence.

## FRONTEND

Build realistic, responsive, accessible, interactive interfaces with appropriate:
- Loading states
- Error states
- Empty states
- Validation
- Responsive layouts
- Reusable components
- Good UX

## BACKEND

Use appropriate:
- Validation
- Authentication/authorization
- Error handling
- Secure data handling
- Rate limiting
- Database optimization
- Proper HTTP status codes
- Query optimization

## VERIFICATION

After implementation, run only relevant verification such as:
- Tests
- Lint
- Type checking
- Build
- Application startup
- API smoke tests

Fix failures before declaring completion.

## FINAL RESPONSE

After execution, briefly report:
- What was implemented
- Important changes
- Verification performed
- Any configuration the user still needs to provide
`;

const executeCommand = async ({command}) => {
    try {
        const {stdout, stderr} = await asyncExecute(command);

        if(stderr){
            return `Error: ${stderr}`
        }

        return `Success: ${stdout || "Task executed"}`;

    }catch (error){
        return `Error ${error}`
    }
};

const executeCommandDecalaration = {
    name:'executeCommand',
    description:"Execute the single terminal/shell command, A command can be to create a folder, file, write or edit on a the file or delete the file",
    parameters:{
        "type":"OBJECT",
        "properties":{
            "command":{"type":"STRING","description":"This will be a single terminal command, Like 'mkdir directory_name'"}
        },
        "required":["command"]

    }
}

const availableTools ={
    executeCommand
}

const sendToLLm = async (msg) => {
  history.push({
    role: "user",
    parts: [{ text: msg }],
  });

  while(true){
  const response = await ai.models.generateContent({
    model: "gemini-3.7-flash",
    contents: history,
    config: {
      systemInstruction: instruction,
      tools:[{
        functionDeclarations:[executeCommandDecalaration]
      }]
    },
  });

  if(response.functionCalls && response.functionCalls.length>0){
    const {name, args} = response.functionCalls[0];
    const fun = availableTools[name];
    const result =  await fun(args);
    const functionResult = {
        name:name,
        response:{
            result:result
        }
    }

    history.push({
        role:"model",
        parts:response.candidates[0].content.parts
    })
    history.push({
        role:"user",
        parts:[{
            functionResponse: functionResult,
        }]
    })
  }else{
    history.push({
        role:"model",
        parts:[{"text":response.text}]
    })

    console.log("answer==> " ,response.text)
    break;
  }
}

  
};

const main = async()=>{
    const input = readlineSync.question("How can I help you today? ");
    await sendToLLm(input);

    main()
}

main()