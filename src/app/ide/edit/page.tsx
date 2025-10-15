'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Editor from '@monaco-editor/react';
import {
  Play,
  Share,
  ArrowLeft,
  Copy,
  Check,
  Eye,
  Sparkles,
  ChevronUp,
  ChevronDown,
  TextCursorInput,
  Send,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback } from 'react';

export default function IDEEditPage() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [title, setTitle] = useState('');
  const [output, setOutput] = useState('');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editorWidth, setEditorWidth] = useState(70);
  const [isDragging, setIsDragging] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);

  // Submission state
  const [showSubmissionModal, setShowSubmissionModal] = useState(false);
  const [batches, setBatches] = useState<any[]>([]);
  const [submissionData, setSubmissionData] = useState({
    title: '',
    batchId: '',
    commitMessage: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [submissionId, setSubmissionId] = useState('');

  // Gemini state
  const [geminiQuery, setGeminiQuery] = useState('');
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiResponse, setGeminiResponse] = useState<{ summary: string; newCode: string } | null>(null);
  const [geminiError, setGeminiError] = useState<string | null>(null);

  // State for collapsible panels on mobile
  const [activeMobilePanel, setActiveMobilePanel] = useState<'input' | 'output' | 'gemini'>('input');

  // State for vertical panel resizing
  const [panelHeights, setPanelHeights] = useState([25, 45, 30]); // [input, output, gemini] percentages
  const [isDraggingPanel, setIsDraggingPanel] = useState<number | null>(null); // index of divider being dragged
  const rightPanelRef = useRef<HTMLDivElement>(null);
  const dragStartY = useRef(0);

  // Detect mobile devices
  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);

    return () => {
      window.removeEventListener('resize', checkIfMobile);
    };
  }, []);

  // Load submission data if editing existing submission
  useEffect(() => {
    const submissionParam = searchParams.get('submission');
    
    if (submissionParam) {
      // Fetch submission data from API
      fetchSubmissionForEdit(submissionParam);
    } else {
      // Default new project setup
      const lang = searchParams.get('language') || 'javascript';
      const codeParam = searchParams.get('code');
      const titleParam = searchParams.get('title');

      setLanguage(lang);
      setTitle(titleParam || `New ${lang.charAt(0).toUpperCase() + lang.slice(1)} Project`);
      
      if (codeParam) {
        setCode(decodeURIComponent(codeParam));
      } else {
        setCode(getLanguageTemplate(lang));
      }
    }
  }, [searchParams]);

  // Fetch submission data for editing
  const fetchSubmissionForEdit = async (submissionId: string) => {
    try {
      const response = await fetch(`/api/submissions/${submissionId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch submission');
      }
      
      const data = await response.json();
      const submission = data.submission;
      
      // Load the submission data into the IDE
      setLanguage(submission.language.toLowerCase());
      setCode(submission.code);
      setTitle(submission.title);
      setSubmissionId(submissionId);
      
      // Initialize submission form
      setSubmissionData(prev => ({
        ...prev,
        title: submission.title
      }));
      
    } catch (error) {
      console.error('Error fetching submission for edit:', error);
      // Fallback to default template
      const lang = 'javascript';
      setLanguage(lang);
      setCode(getLanguageTemplate(lang));
      setTitle(`New ${lang.charAt(0).toUpperCase() + lang.slice(1)} Project`);
    }
  };

  // Fetch available batches for submission
  useEffect(() => {
    if (user?.role === 'student') {
      fetchBatches();
    }
  }, [user]);

  const fetchBatches = async () => {
    try {
      const response = await fetch('/api/batches/my');
      if (response.ok) {
        const data = await response.json();
        setBatches(data.batches || []);
      }
    } catch (error) {
      console.error('Error fetching batches:', error);
    }
  };

  // Helper function to get template code for different languages
  const getLanguageTemplate = (lang: string) => {
    const templates = {
      javascript: `// Welcome to Codelinkr IDE - JavaScript
console.log("Hello, World!");

// Example: Array operations
const numbers = [1, 2, 3, 4, 5];
console.log("Array:", numbers);
console.log("Sum:", numbers.reduce((a, b) => a + b, 0));

// Write your JavaScript solution here
function solve() {
    // Example: Find maximum number in array
    const arr = [64, 34, 25, 12, 22, 11, 90];
    console.log("Max number:", Math.max(...arr));
    
    // Your code here
}

solve();`,
      python: `# Welcome to Codelinkr IDE - Python
print("Hello, World!")

# Example: List operations
numbers = [1, 2, 3, 4, 5]
print(f"List: {numbers}")
print(f"Sum: {sum(numbers)}")

# Write your Python solution here
def solve():
    # Example: Find maximum number in list
    arr = [64, 34, 25, 12, 22, 11, 90]
    print(f"Max number: {max(arr)}")
    
    # Your code here
    pass

solve()`,
      java: `// Welcome to Codelinkr IDE - Java
import java.util.*;

public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
        
        // Example: Array operations
        int[] numbers = {1, 2, 3, 4, 5};
        System.out.println("Array: " + Arrays.toString(numbers));
        System.out.println("Sum: " + Arrays.stream(numbers).sum());
        
        // Call your solution
        solve();
    }
    
    public static void solve() {
        // Example: Find maximum number in array
        int[] arr = {64, 34, 25, 12, 22, 11, 90};
        int max = Arrays.stream(arr).max().orElse(0);
        System.out.println("Max number: " + max);
        
        // Your code here
    }
}`,
      cpp: `// Welcome to Codelinkr IDE - C++
#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

int main() {
    cout << "Hello, World!" << endl;
    
    // Example: Vector operations
    vector<int> numbers = {1, 2, 3, 4, 5};
    cout << "Vector size: " << numbers.size() << endl;
    cout << "Sum: " << accumulate(numbers.begin(), numbers.end(), 0) << endl;
    
    // Call your solution
    solve();
    
    return 0;
}

void solve() {
    // Example: Find maximum number in vector
    vector<int> arr = {64, 34, 25, 12, 22, 11, 90};
    int maxNum = *max_element(arr.begin(), arr.end());
    cout << "Max number: " << maxNum << endl;
    
    // Your code here
}`,
      c: `// Welcome to Codelinkr IDE - C
#include <stdio.h>
#include <stdlib.h>

void solve();

int main() {
    printf("Hello, World!\\n");
    
    // Example: Array operations
    int numbers[] = {1, 2, 3, 4, 5};
    int size = sizeof(numbers) / sizeof(numbers[0]);
    
    printf("Array size: %d\\n", size);
    
    int sum = 0;
    for (int i = 0; i < size; i++) {
        sum += numbers[i];
    }
    printf("Sum: %d\\n", sum);
    
    // Call your solution
    solve();
    
    return 0;
}

void solve() {
    // Example: Find maximum number in array
    int arr[] = {64, 34, 25, 12, 22, 11, 90};
    int size = sizeof(arr) / sizeof(arr[0]);
    
    int max = arr[0];
    for (int i = 1; i < size; i++) {
        if (arr[i] > max) {
            max = arr[i];
        }
    }
    
    printf("Max number: %d\\n", max);
    
    // Your code here
}`
    };
    
    return templates[lang as keyof typeof templates] || templates.javascript;
  };

  const runCode = async () => {
    setLoading(true);
    setOutput('Running code...');
    
    try {
      const response = await fetch('/api/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code,
          language,
          input,
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        setOutput(data.output || 'Code executed successfully with no output.');
      } else {
        setOutput(`Error: ${data.error || 'Failed to execute code'}`);
      }
    } catch (error) {
      setOutput(`Error: ${error instanceof Error ? error.message : 'Failed to execute code'}`);
    } finally {
      setLoading(false);
    }
  };

  const generateShareToken = () => {
    const token = Math.random().toString(36).substring(2, 15) + 
                  Math.random().toString(36).substring(2, 15);
    const url = `${window.location.origin}/shared/${token}`;
    setShareUrl(url);
    setShowShareModal(true);
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy: ', err);
    }
  };

  // Mouse drag for horizontal resize
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    e.preventDefault();
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !containerRef.current) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const newWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;
    const clampedWidth = Math.min(Math.max(newWidth, 30), 80);
    setEditorWidth(clampedWidth);
  }, [isDragging]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Panel resize handlers
  const handlePanelMouseDown = (e: React.MouseEvent, index: number) => {
    setIsDraggingPanel(index);
    dragStartY.current = e.clientY;
    e.preventDefault();
  };

  const handlePanelMouseMove = useCallback((e: MouseEvent) => {
    if (isDraggingPanel === null || !rightPanelRef.current) return;

    const containerRect = rightPanelRef.current.getBoundingClientRect();
    const deltaY = e.clientY - dragStartY.current;
    const deltaPercent = (deltaY / containerRect.height) * 100;

    setPanelHeights(prev => {
      const newHeights = [...prev];
      const currentIndex = isDraggingPanel;
      const nextIndex = currentIndex + 1;

      // Adjust current and next panel heights
      const newCurrentHeight = Math.max(10, Math.min(80, prev[currentIndex] + deltaPercent));
      const newNextHeight = Math.max(10, Math.min(80, prev[nextIndex] - deltaPercent));

      // Only update if both panels stay within bounds
      if (newCurrentHeight >= 10 && newNextHeight >= 10 && 
          newCurrentHeight <= 80 && newNextHeight <= 80) {
        newHeights[currentIndex] = newCurrentHeight;
        newHeights[nextIndex] = newNextHeight;
      }

      return newHeights;
    });

    dragStartY.current = e.clientY;
  }, [isDraggingPanel]);

  const handlePanelMouseUp = useCallback(() => {
    setIsDraggingPanel(null);
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  useEffect(() => {
    if (isDraggingPanel !== null) {
      document.addEventListener('mousemove', handlePanelMouseMove);
      document.addEventListener('mouseup', handlePanelMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handlePanelMouseMove);
      document.removeEventListener('mouseup', handlePanelMouseUp);
    };
  }, [isDraggingPanel, handlePanelMouseMove, handlePanelMouseUp]);

  const submitCode = async () => {
    if (!submissionData.title || !submissionData.batchId) {
      alert('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/submissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: submissionData.title,
          code,
          language,
          batchId: submissionData.batchId,
          commitMessage: submissionData.commitMessage || `Updated ${submissionData.title}`,
          originalSubmissionId: submissionId || undefined // Include if this is an update
        }),
      });

      if (response.ok) {
        const result = await response.json();
        alert('Code submitted successfully!');
        setShowSubmissionModal(false);
        
        // Redirect to the submission detail page
        router.push(`/submissions/${result.submission.id}`);
      } else {
        const error = await response.json();
        alert(`Submission failed: ${error.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Submission error:', error);
      alert('Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // AI Code Review with Gemini
  const askGemini = async () => {
    if (!geminiQuery.trim()) {
      setGeminiError('Please enter a question or request');
      return;
    }

    setGeminiLoading(true);
    setGeminiError(null);
    setGeminiResponse(null);

    try {
      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code,
          language,
          query: geminiQuery,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success) {
        setGeminiResponse(data.response);
      } else {
        setGeminiError(data.error || 'Failed to get AI response');
      }
    } catch (error) {
      console.error('Gemini API error:', error);
      setGeminiError('Failed to connect to AI service. Please try again.');
    } finally {
      setGeminiLoading(false);
    }
  };

  const applyAICode = () => {
    if (geminiResponse?.newCode) {
      setCode(geminiResponse.newCode);
      setGeminiResponse(null);
      setGeminiQuery('');
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-white text-xl">Please log in to access the IDE</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      {/* Header */}
      <header className="bg-gray-800/50 backdrop-blur-sm border-b border-gray-700">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link
                href={submissionId ? `/submissions/${submissionId}` : "/submissions"}
                className="flex items-center text-gray-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="h-5 w-5 mr-1" />
                {submissionId ? 'Back to Submission' : 'Back to Submissions'}
              </Link>
              <div className="h-6 border-l border-gray-600"></div>
              <div>
                <h1 className="text-2xl font-bold text-white">{title}</h1>
                <p className="text-gray-400">Language: {language}</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
                <option value="java">Java</option>
                <option value="cpp">C++</option>
                <option value="c">C</option>
              </select>

              <button
                onClick={runCode}
                disabled={loading}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white rounded-lg transition-colors"
              >
                <Play className="h-4 w-4" />
                <span>{loading ? 'Running...' : 'Run'}</span>
              </button>

              {user.role === 'student' && (
                <button
                  onClick={() => setShowSubmissionModal(true)}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  <Send className="h-4 w-4" />
                  <span>{submissionId ? 'Resubmit' : 'Submit'}</span>
                </button>
              )}

              <button
                onClick={generateShareToken}
                className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
              >
                <Share className="h-4 w-4" />
                <span>Share</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main IDE Interface */}
      <div className="flex-1 flex" ref={containerRef}>
        {/* Code Editor */}
        <div 
          style={{ width: isMobile ? '100%' : `${editorWidth}%` }}
          className="relative"
        >
          <Editor
            height="calc(100vh - 80px)"
            defaultLanguage={language}
            language={language}
            value={code}
            onChange={(value) => setCode(value || '')}
            theme="vs-dark"
            options={{
              minimap: { enabled: !isMobile },
              scrollBeyondLastLine: false,
              fontSize: 14,
              lineNumbers: 'on',
              wordWrap: 'on',
              automaticLayout: true,
            }}
          />
        </div>

        {/* Resize Handle - Hidden on mobile */}
        {!isMobile && (
          <div
            className="w-1 bg-gray-600 hover:bg-blue-500 cursor-col-resize transition-colors"
            onMouseDown={handleMouseDown}
          />
        )}

        {/* Right Panel */}
        <div 
          style={{ width: isMobile ? '0%' : `${100 - editorWidth}%` }}
          className={`flex flex-col bg-gray-800 ${isMobile ? 'hidden' : 'block'}`}
          ref={rightPanelRef}
        >
          {/* Input Panel */}
          <div style={{ height: `${panelHeights[0]}%` }} className="min-h-0 flex flex-col border-b border-gray-700">
            <div className="p-4 border-b border-gray-700 bg-gray-700">
              <h3 className="text-white font-semibold flex items-center">
                <TextCursorInput className="h-4 w-4 mr-2" />
                Input
              </h3>
            </div>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter input for your program..."
              className="flex-1 p-4 bg-gray-800 text-white resize-none focus:outline-none font-mono text-sm"
            />
          </div>

          {/* Resize Handle */}
          <div
            className="h-1 bg-gray-600 hover:bg-blue-500 cursor-row-resize transition-colors"
            onMouseDown={(e) => handlePanelMouseDown(e, 0)}
          />

          {/* Output Panel */}
          <div style={{ height: `${panelHeights[1]}%` }} className="min-h-0 flex flex-col border-b border-gray-700">
            <div className="p-4 border-b border-gray-700 bg-gray-700">
              <h3 className="text-white font-semibold flex items-center">
                <Eye className="h-4 w-4 mr-2" />
                Output
              </h3>
            </div>
            <div className="flex-1 p-4 bg-gray-900 text-green-400 font-mono text-sm overflow-auto whitespace-pre-wrap">
              {output || 'Run your code to see output here...'}
            </div>
          </div>

          {/* Resize Handle */}
          <div
            className="h-1 bg-gray-600 hover:bg-blue-500 cursor-row-resize transition-colors"
            onMouseDown={(e) => handlePanelMouseDown(e, 1)}
          />

          {/* AI Assistant Panel */}
          <div style={{ height: `${panelHeights[2]}%` }} className="min-h-0 flex flex-col">
            <div className="p-4 border-b border-gray-700 bg-gray-700">
              <h3 className="text-white font-semibold flex items-center">
                <Sparkles className="h-4 w-4 mr-2" />
                AI Assistant
              </h3>
            </div>
            <div className="flex-1 flex flex-col p-4 bg-gray-800 overflow-hidden">
              <div className="flex space-x-2 mb-4">
                <input
                  type="text"
                  value={geminiQuery}
                  onChange={(e) => setGeminiQuery(e.target.value)}
                  placeholder="Ask AI about your code..."
                  className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onKeyPress={(e) => e.key === 'Enter' && askGemini()}
                />
                <button
                  onClick={askGemini}
                  disabled={geminiLoading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded text-sm transition-colors"
                >
                  {geminiLoading ? '...' : 'Ask'}
                </button>
              </div>

              <div className="flex-1 overflow-auto">
                {geminiError && (
                  <div className="text-red-400 text-sm mb-4 p-3 bg-red-900/20 rounded">
                    {geminiError}
                  </div>
                )}

                {geminiResponse && (
                  <div className="text-sm space-y-4">
                    <div>
                      <h4 className="text-blue-400 font-semibold mb-2">AI Analysis:</h4>
                      <p className="text-gray-300 whitespace-pre-wrap">{geminiResponse.summary}</p>
                    </div>

                    {geminiResponse.newCode && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-green-400 font-semibold">Suggested Code:</h4>
                          <button
                            onClick={applyAICode}
                            className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs transition-colors"
                          >
                            Apply Code
                          </button>
                        </div>
                        <pre className="text-gray-300 bg-gray-900 p-3 rounded text-xs overflow-auto">
                          {geminiResponse.newCode}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Toggle Buttons */}
        {isMobile && (
          <div className="fixed bottom-4 right-4 flex flex-col space-y-2">
            <button
              onClick={() => setActiveMobilePanel(activeMobilePanel === 'input' ? 'output' : 'input')}
              className="p-3 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg transition-colors"
            >
              {activeMobilePanel === 'input' ? <Eye className="h-5 w-5" /> : <TextCursorInput className="h-5 w-5" />}
            </button>
            <button
              onClick={() => setActiveMobilePanel(activeMobilePanel === 'gemini' ? 'output' : 'gemini')}
              className="p-3 bg-purple-600 hover:bg-purple-700 text-white rounded-full shadow-lg transition-colors"
            >
              <Sparkles className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Share Your Code</h3>
              <button
                onClick={() => setShowShareModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Share URL:
                </label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={shareUrl}
                    readOnly
                    className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white text-sm focus:outline-none"
                  />
                  <button
                    onClick={copyToClipboard}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm transition-colors flex items-center space-x-2"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    <span>{copied ? 'Copied!' : 'Copy'}</span>
                  </button>
                </div>
              </div>
              
              <p className="text-sm text-gray-400">
                Anyone with this link can view your code. The link will expire after 24 hours.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Submission Modal */}
      {showSubmissionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">
                {submissionId ? 'Resubmit Code' : 'Submit Code'}
              </h3>
              <button
                onClick={() => setShowSubmissionModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Title *
                </label>
                <input
                  type="text"
                  value={submissionData.title}
                  onChange={(e) => setSubmissionData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter submission title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Batch *
                </label>
                <select
                  value={submissionData.batchId}
                  onChange={(e) => setSubmissionData(prev => ({ ...prev, batchId: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select a batch</option>
                  {batches.map((batch) => (
                    <option key={batch.id} value={batch.id}>
                      {batch.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Commit Message
                </label>
                <input
                  type="text"
                  value={submissionData.commitMessage}
                  onChange={(e) => setSubmissionData(prev => ({ ...prev, commitMessage: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={`Updated ${submissionData.title || 'code'}`}
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  onClick={() => setShowSubmissionModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-600 text-gray-300 rounded hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={submitCode}
                  disabled={submitting}
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded transition-colors"
                >
                  {submitting ? 'Submitting...' : (submissionId ? 'Resubmit' : 'Submit')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}