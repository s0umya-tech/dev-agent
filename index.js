import {GoogleGenAI} from '@google/genai';
import readlineSync from 'readline-sync'
const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY});
const history =[]

const chat = async (userMessage) =>{
    history.push({
        role:"user",
        parts:[{text:userMessage}]
    })
    const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents:history
    })
     history.push({
        role:"user",
        parts:[{text:response.text}]
    })
    console.log(response.text)
}

const main = async ()=>{
    const input = readlineSync.question("Ask question--> ");
    await chat(input);
    main();

}
    main();

    