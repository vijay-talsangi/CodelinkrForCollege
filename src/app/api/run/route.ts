import { NextResponse } from 'next/server';
import axios from 'axios';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { code, language, version, stdin = '', input = '' } = body;
    
    // Use input as stdin if provided (for compatibility with different payloads)
    const finalStdin = stdin || input;

    console.log('Received request body:', JSON.stringify(body, null, 2));

    if (!code) {
      return NextResponse.json({ error: 'Code is required' }, { status: 400 });
    }

    if (!language) {
      return NextResponse.json({ error: 'Language is required' }, { status: 400 });
    }

    // Map language to appropriate version if not provided or invalid
    const getDefaultVersion = (lang: string) => {
      switch (lang.toLowerCase()) {
        case 'java': return '15.0.2';
        case 'python': return '3.10.0';
        case 'javascript': return '18.15.0';
        case 'cpp': return '10.2.0';
        case 'c': return '10.2.0';
        default: return undefined;
      }
    };

    const finalVersion = version && version !== '1' ? version : getDefaultVersion(language);
    
    console.log('Original version:', version);
    console.log('Final version after processing:', finalVersion);

    // Call Piston API to execute the code
    const apiUrl = process.env.RUNLINK;
    
    // Get appropriate file extension and name based on language
    const getFileName = (lang: string) => {
      switch (lang.toLowerCase()) {
        case 'java': return 'Main.java';
        case 'python': return 'main.py';
        case 'javascript': return 'main.js';
        case 'cpp': return 'main.cpp';
        case 'c': return 'main.c';
        default: return 'main';
      }
    };
    
    const payload = {
      language,
      version: finalVersion,
      files: [{ name: getFileName(language), content: code }],
      stdin: finalStdin,
      args: [],
      compile_timeout: 10000, // 10 seconds
      run_timeout: 5000, // 5 seconds
    };
    
    console.log('API URL:', apiUrl);
    console.log('Payload:', JSON.stringify(payload, null, 2));
    
    const response = await axios.post(
      apiUrl!,
      payload,
      {
        timeout: 15000, // Overall request timeout
        headers: {
          'Content-Type': 'application/json',
        }
      }
    );

    const result = response.data;

    // Check for compilation errors
    if (result.compile && result.compile.code !== 0) {
      return NextResponse.json({
        output: `Compilation Error:\n${result.compile.output}`,
        error: true,
        compilationError: true
      });
    }

    // Check for runtime errors
    if (result.run.code !== 0) {
      return NextResponse.json({
        output: `Runtime Error (code ${result.run.code}):\n${result.run.output}`,
        error: true,
        runtimeError: true
      });
    }

    // Success case
    return NextResponse.json({
      output: result.run.output,
      error: false,
      executionTime: result.run.time
    });
  } catch (error: unknown) {
    console.error('API execution error:', error);
    
    // Handle axios errors
    if (axios.isAxiosError(error) && error.response) {
      // The server responded with a status code outside the 2xx range
      console.error('Piston API Error Response:', error.response.data);
      console.error('Piston API Error Status:', error.response.status);
      return NextResponse.json(
        { error: `Server Error: ${error.response.status}`, details: error.response.data },
        { status: error.response.status }
      );
    } else if (axios.isAxiosError(error) && error.request) {
      // The request was made but no response was received
      return NextResponse.json(
        { error: 'No response from execution server. It might be offline or overloaded.' },
        { status: 503 }
      );
    } else if ((error as Error & { code?: string }).code === 'ECONNABORTED') {
      // Timeout occurred
      return NextResponse.json(
        { error: 'Code execution timed out. Your code might have an infinite loop or is too complex.' },
        { status: 408 }
      );
    } else {
      // Something else happened
      return NextResponse.json(
        { error: `Error: ${(error as Error).message}` },
        { status: 500 }
      );
    }
  }
}