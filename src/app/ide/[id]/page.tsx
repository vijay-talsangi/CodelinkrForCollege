'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Editor from '@monaco-editor/react';
import { supabase } from '@/lib/supabase';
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

type Project = {
  id: string;
  title: string;
  code: string;
  language: string;
  version: string;
  user_id: string;
  is_public: boolean;
  share_token: string | null;
  created_at: string;
  updated_at: string;
};

export default function IDEPage() {
  const { user } = useAuth();
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [version, setVersion] = useState('');
  const [output, setOutput] = useState('');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editorWidth, setEditorWidth] = useState(70);
  const [isDragging, setIsDragging] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [hasEditPermission, setHasEditPermission] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);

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
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Gemini state
  const [geminiQuery, setGeminiQuery] = useState('');
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiResponse, setGeminiResponse] = useState<{ summary: string; newCode: string } | null>(null);
  const [geminiError, setGeminiError] = useState<string | null>(null);

  // State for collapsible panels on mobile
  const [activeMobilePanel, setActiveMobilePanel] = useState<'input' | 'output' | 'gemini'>('input');

  // State for vertical panel resizing
  
  // Submission state
  const [showSubmissionModal, setShowSubmissionModal] = useState(false);
  const [batches, setBatches] = useState<any[]>([]);
  const [submissionData, setSubmissionData] = useState({
    title: '',
    batchId: '',
    commitMessage: ''
  });
  const [submitting, setSubmitting] = useState(false);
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

  const loadProject = useCallback(async () => {
    try {
      // Check if projectId is a valid language, otherwise use default
      const validLanguages = ['javascript', 'python', 'java', 'cpp', 'c'];
      const selectedLanguage = validLanguages.includes(projectId) ? projectId : 'javascript';
      
      setLanguage(selectedLanguage);
      
      // For now, just initialize with default values
      // In the new system, IDE works as a general editor
      const defaultProject: Project = {
        id: projectId,
        title: `New ${selectedLanguage.charAt(0).toUpperCase() + selectedLanguage.slice(1)} Project`,
        code: getLanguageTemplate(selectedLanguage),
        language: selectedLanguage,
        version: '1',
        user_id: user?.id || '',
        is_public: false,
        share_token: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      setProject(defaultProject);
      setCode(defaultProject.code);
      setVersion('1');

      // In the new system, students can always edit (for submissions)
      setIsOwner(true);
      setHasEditPermission(true);

      // Generate a share token for this session
      const sessionToken = Math.random().toString(36).substring(2, 15);
      setShareUrl(`${process.env.NEXT_PUBLIC_APP_URL}/shared/${sessionToken}`);
    } catch (error) {
      console.error('Error loading project:', error);
      router.push('/dashboard');
    }
  }, [projectId, router, user?.id]);

  // Load project data
  useEffect(() => {
    if (projectId && user) {
      loadProject();
    }
  }, [projectId, user, loadProject]);

  const saveProject = useCallback(async () => {
    if (!project || !hasEditPermission) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('projects')
        .update({
          code,
          language,
          version,
          updated_at: new Date().toISOString(),
        })
        .eq('id', projectId);

      if (error) throw error;
    } catch (error) {
      console.error('Error saving project:', error);
    } finally {
      setSaving(false);
    }
  }, [project, hasEditPermission, code, language, version, projectId]);

  // Auto-save functionality
  // useEffect(() => {
  //   if (project && hasEditPermission && code !== project.code) {
  //     if (saveTimeoutRef.current) {
  //       clearTimeout(saveTimeoutRef.current);
  //     }

  //     saveTimeoutRef.current = setTimeout(() => {
  //       saveProject();
  //     }, 1000); // Auto-save after 2 seconds of inactivity
  //   }

  //   return () => {
  //     if (saveTimeoutRef.current) {
  //       clearTimeout(saveTimeoutRef.current);
  //     }
  //   };
  // }, [code, project, hasEditPermission, saveProject]);

  const handleRun = async () => {
    setLoading(true);
    setActiveMobilePanel('input');
    setPanelHeights(panelHeights[2] > 10 ? [45, 45, 10] : [30, 30, 40]);
    try {
      const res = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language, version, stdin: input }),
      });
      const data = await res.json();
      setOutput(data.output || data.error);
    } catch (error) {
      setOutput('Error executing code');
      console.error('Execution error:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateShareToken = async () => {
    if (!isOwner) return;

    try {
      const shareToken = Math.random().toString(36).substring(2, 15) +
        Math.random().toString(36).substring(2, 15);

      const { error } = await supabase
        .from('projects')
        .update({
          share_token: shareToken,
          is_public: true
        })
        .eq('id', projectId);

      if (error) throw error;

      const newShareUrl = `${process.env.NEXT_PUBLIC_APP_URL}/shared/${shareToken}`;
      setShareUrl(newShareUrl);
      setProject(prev => prev ? { ...prev, share_token: shareToken, is_public: true } : null);
    } catch (error) {
      console.error('Error generating share token:', error);
    }
  };

  const copyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy URL:', error);
    }
  };

  const handleAskGemini = async () => {
    setGeminiLoading(true);
    setGeminiResponse(null);
    setGeminiError(null);
    try {
      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, query: geminiQuery, language }),
      });
      const data = await res.json();
      if (res.ok) {
        setGeminiResponse(data);
      } else {
        setGeminiError(data.error || 'Failed to get response from Gemini.');
      }
    } catch (error) {
      setGeminiError('Error communicating with Gemini.');
      console.error('Gemini error:', error);
    } finally {
      setGeminiLoading(false);
    }
  };

  const handleAcceptCode = () => {
    if (geminiResponse?.newCode) {
      setCode(geminiResponse.newCode);
      setGeminiResponse(null);
    }
  };

  // Language change handler
  const handleLanguageChange = (newLanguage: string) => {
    setLanguage(newLanguage);
    setCode(getLanguageTemplate(newLanguage));
    // Update project title to reflect new language
    if (project) {
      const newTitle = `New ${newLanguage.charAt(0).toUpperCase() + newLanguage.slice(1)} Project`;
      setProject({ ...project, title: newTitle, language: newLanguage });
    }
  };

  // Available programming languages
  const availableLanguages = [
    { value: 'javascript', label: 'JavaScript' },
    { value: 'python', label: 'Python' },
    { value: 'java', label: 'Java' },
    { value: 'cpp', label: 'C++' },
    { value: 'c', label: 'C' },
  ];

  // Submission functions
  const fetchBatches = async () => {
    try {
      const response = await fetch('/api/batches', {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        setBatches(data.batches);
      }
    } catch (error) {
      console.error('Failed to fetch batches:', error);
    }
  };

  const handleSubmission = async () => {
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
        credentials: 'include',
        body: JSON.stringify({
          title: submissionData.title,
          code,
          language,
          batchId: submissionData.batchId,
          commitMessage: submissionData.commitMessage
        }),
      });

      if (response.ok) {
        const data = await response.json();
        alert('Code submitted successfully! Your submission will be evaluated by AI.');
        setShowSubmissionModal(false);
        setSubmissionData({ title: '', batchId: '', commitMessage: '' });
        router.push('/submissions');
      } else {
        const error = await response.json();
        alert(error.error || 'Submission failed');
      }
    } catch (error) {
      console.error('Submission error:', error);
      alert('Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTurnIn = () => {
    if (!user || user.role !== 'student') {
      alert('Only students can submit code');
      return;
    }
    
    fetchBatches();
    setShowSubmissionModal(true);
  };

  // Resizing logic for main panels
  const startDrag = () => {
    if (isMobile) return;
    setIsDragging(true);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const stopDrag = useCallback(() => {
    setIsDragging(false);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  const onDrag = useCallback((e: MouseEvent) => {
    if (!isDragging || !containerRef.current || isMobile) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const containerWidth = containerRect.width;
    const mouseX = e.clientX - containerRect.left;
    const newWidthPercentage = (mouseX / containerWidth) * 100;

    setEditorWidth(Math.min(Math.max(newWidthPercentage, 30), 85));
  }, [isDragging, isMobile, containerRef]);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', onDrag);
      window.addEventListener('mouseup', stopDrag);
      return () => {
        window.removeEventListener('mousemove', onDrag);
        window.removeEventListener('mouseup', stopDrag);
      };
    }
  }, [isDragging, onDrag, stopDrag]);

  // Vertical Resizing Logic for side panel
  const startPanelDrag = useCallback((e: React.MouseEvent, dividerIndex: number) => {
    e.preventDefault();
    setIsDraggingPanel(dividerIndex);
    dragStartY.current = e.clientY;
    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';
  }, []);

  const stopPanelDrag = useCallback(() => {
    setIsDraggingPanel(null);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  const onPanelDrag = useCallback((e: MouseEvent) => {
    if (isDraggingPanel === null || !rightPanelRef.current) return;

    const deltaY = e.clientY - dragStartY.current;
    dragStartY.current = e.clientY;

    const totalHeight = rightPanelRef.current.getBoundingClientRect().height;
    if (totalHeight === 0) return;

    const deltaPercent = (deltaY / totalHeight) * 100;

    const newHeights = [...panelHeights];
    const minHeight = 10;

    if (isDraggingPanel === 0) { // Divider between Input and Output
      if (newHeights[0] + deltaPercent > minHeight && newHeights[1] - deltaPercent > minHeight) {
        newHeights[0] += deltaPercent;
        newHeights[1] -= deltaPercent;
        setPanelHeights(newHeights);
      }
    } else if (isDraggingPanel === 1) { // Divider between Output and Gemini
      if (newHeights[1] + deltaPercent > minHeight && newHeights[2] - deltaPercent > minHeight) {
        newHeights[1] += deltaPercent;
        newHeights[2] -= deltaPercent;
        setPanelHeights(newHeights);
      }
    }

  }, [isDraggingPanel, panelHeights]);

  useEffect(() => {
    if (isDraggingPanel !== null) {
      window.addEventListener('mousemove', onPanelDrag);
      window.addEventListener('mouseup', stopPanelDrag);
      return () => {
        window.removeEventListener('mousemove', onPanelDrag);
        window.removeEventListener('mouseup', stopPanelDrag);
      };
    }
  }, [isDraggingPanel, onPanelDrag, stopPanelDrag]);


  if (!project) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading project...</div>
      </div>
    );
  }

  // Responsive layout values
  const editorStyle = {
    width: isMobile ? '100%' : `${editorWidth}%`,
    height: isMobile ? '50vh' : '100%'
  };

  const panelStyle = {
    width: isMobile ? '100%' : `${100 - editorWidth}%`,
    height: isMobile ? '50vh' : '100%'
  };

  const mobilePanelContent = (panel: 'input' | 'gemini') => (
    <div className={`flex-1 overflow-y-auto p-4 ${activeMobilePanel === panel ? '' : 'hidden'}`}>
      {panel === 'input' && (
        <div style={{ height: '35vh' }}>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full h-25 bg-gray-700 border border-gray-600 rounded p-2 text-white text-sm overflow-auto resize-none"
            placeholder="Enter input for your code here..."
          />
          <pre className="max-h-40 bg-gray-800 border border-gray-700 rounded p-4 text-green-400 whitespace-pre-wrap overflow-auto text-sm">
            {output || 'Run the code to see output here.'}
          </pre>
        </div>
      )}
      {panel === 'gemini' && (
        <div className="space-y-2 overflow-y-auto" style={{ height: '30vh' }}>
          <textarea
            value={geminiQuery}
            onChange={(e) => setGeminiQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault(); // Prevent adding a new line
                handleAskGemini(); // Submit the query
              }
            }}
            className="w-full bg-gray-700 border border-gray-600 rounded p-2 text-white text-sm"
            rows={2}
            placeholder="Ask Assistant to explain, refactor, or optimize..."
          />
          <button
            onClick={handleAskGemini}
            className="w-full bg-purple-600 hover:bg-purple-700 px-3 py-2 rounded flex items-center justify-center space-x-2 transition text-sm"
            disabled={geminiLoading}
          >
            <span>{geminiLoading ? 'Thinking...' : 'Ask Assistant'}</span>
          </button>

          {geminiLoading && <div className="mt-2 text-center">Loading...</div>}
          {geminiError && <div className="mt-2 p-2 bg-red-900/50 text-red-400 rounded">{geminiError}</div>}
          {geminiResponse && (
            <div className="mt-2 bg-gray-700 rounded p-2 space-y-2">
              <div>
                <h3 className="font-bold">Summary:</h3>
                <p className="text-sm">{geminiResponse.summary}</p>
              </div>
              <div>
                <h3 className="font-bold">New Code:</h3>
                <pre className="bg-gray-800 border border-gray-600 rounded p-2 text-sm overflow-auto">
                  <code>{geminiResponse.newCode}</code>
                </pre>
              </div>
              <button
                onClick={handleAcceptCode}
                className="w-full bg-green-600 hover:bg-green-700 py-2 rounded transition"
              >
                Accept Code
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  // Check authentication first
  if (!user) {
    window.location.href = `/sign-in?redirect=/ide/${projectId}`;
    return (
      <main className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <div className="text-xl">Redirecting to login...</div>
      </main>
    );
  }

  // Show loading state while project is being loaded
  if (!project) {
    return (
      <main className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <div className="text-xl">Loading IDE...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-900 text-white p-0 font-sans">
      <div className="flex flex-col h-screen" ref={containerRef}>
        {/* Header */}
        <header className="bg-gray-800 border-b border-gray-700 p-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center space-x-4">
              <Link
                href="/dashboard"
                className="text-gray-400 hover:text-white transition"
              >
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div>
                <h1 className="text-xl font-semibold">{project.title}</h1>
                <div className="flex items-center space-x-2 text-sm text-gray-400">
                  <span>Language:</span>
                  <select
                    value={language}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                    className="bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {availableLanguages.map((lang) => (
                      <option key={lang.value} value={lang.value}>
                        {lang.label}
                      </option>
                    ))}
                  </select>
                  {saving && <span>• Saving...</span>}
                  {!hasEditPermission && (
                    <span className="flex items-center space-x-1">
                      • <Eye className="h-3 w-3" /> <span>Read-only</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {user?.role === 'student' && (
                <button
                  onClick={handleTurnIn}
                  className="bg-purple-600 hover:bg-purple-700 px-3 py-2 rounded flex items-center space-x-2 transition text-sm"
                >
                  <Send className="h-4 w-4" />
                  <span>Turn In</span>
                </button>
              )}

              {/* {isOwner && (
                <button
                  onClick={() => setShowShareModal(true)}
                  className="bg-green-600 hover:bg-green-700 px-3 py-2 rounded flex items-center space-x-2 transition text-sm"
                >
                  <Share className="h-4 w-4" />
                  <span>Share</span>
                </button>
              )} */}

              <button
                onClick={handleRun}
                className="bg-blue-600 hover:bg-blue-700 px-3 py-2 rounded flex items-center space-x-2 transition text-sm"
                disabled={loading}
              >
                <Play className="h-4 w-4" />
                <span>{loading ? 'Running...' : 'Run'}</span>
              </button>

              <Link
                href="/dashboard"
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
              >
                Dashboard
              </Link>
            </div>
          </div>
        </header>

        <div className={`flex flex-1 ${isMobile ? 'flex-col' : 'flex-row'} overflow-hidden`}>
          {/* Left Panel - Code Editor */}
          <div
            className="relative"
            style={editorStyle}
          >
            <Editor
              height="100%"
              language={language === 'c++' ? 'cpp' : language}
              value={code}
              theme="vs-dark"
              onChange={(value) => hasEditPermission && setCode(value || '')}
              options={{
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                fontSize: 14,
                lineNumbers: 'on',
                renderLineHighlight: 'all',
                tabSize: 2,
                readOnly: !hasEditPermission,
              }}
            />
          </div>

          {/* Resizable Divider - Hidden on mobile */}
          {!isMobile && (
            <div
              className={`w-2 h-full bg-gray-700 cursor-col-resize hover:bg-blue-500 active:bg-blue-600 transition-colors ${isDragging ? 'bg-blue-600' : ''}`}
              onMouseDown={startDrag}
            />
          )}

          {/* Right Panel */}
          {isMobile ? (
            <div className="flex flex-col" style={panelStyle}>
              <div className="flex bg-gray-800 border-t border-gray-700">
                <button
                  onClick={() => setActiveMobilePanel('input')}
                  className={`flex-1 p-2 text-sm ${activeMobilePanel === 'input' ? 'bg-gray-900' : ''}`}
                >
                  Input/Output
                </button>
                <button
                  onClick={() => setActiveMobilePanel('gemini')}
                  className={`flex-1 p-2 text-sm ${activeMobilePanel === 'gemini' ? 'bg-gray-900' : ''}`}
                >
                  Ask Assistant
                </button>
              </div>
              {mobilePanelContent('input')}
              {mobilePanelContent('gemini')}
            </div>
          ) : (
            <div
              ref={rightPanelRef}
              className="flex flex-col bg-gray-950 overflow-hidden"
              style={panelStyle}
            >
              {/* Input Section */}
              <div className="flex flex-col overflow-hidden" style={{ height: `${panelHeights[0]}%` }}>
                <h2 className="text-lg p-4 font-bold flex items-center space-x-2">
                  <TextCursorInput className="h-5 w-5" />
                  <span>Input</span>
                </h2>
                <div className="flex-1 p-4 pt-2">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    className="w-full h-full bg-gray-700 border border-gray-600 rounded p-2 text-white text-sm resize-none"
                    placeholder="Enter input for your code here..."
                  />
                </div>
              </div>

              {/* Resizer 1 */}
              <div
                className="h-2 w-full bg-gray-700 cursor-row-resize hover:bg-blue-500 active:bg-blue-600 transition-colors flex-shrink-0"
                onMouseDown={(e) => startPanelDrag(e, 0)}
              />

              {/* Output Section */}
              <div className="flex flex-col overflow-hidden" style={{ height: `${panelHeights[1]}%` }}>
                <div className="p-4 flex-shrink-0">
                  <h2 className="text-lg font-bold flex items-center space-x-2">
                    <Play className="h-5 w-5" />
                    <span>Output</span>
                  </h2>
                </div>
                <div className="flex-1 p-4 pt-0">
                  <pre className="max-h-70 bg-gray-800 border border-gray-700 rounded p-4 text-green-400 whitespace-pre-wrap overflow-auto text-sm">
                    {output || 'Run the code to see output here.'}
                  </pre>
                </div>
              </div>

              {/* Resizer 2 */}
              <div
                className="h-2 w-full bg-gray-700 cursor-row-resize hover:bg-blue-500 active:bg-blue-600 transition-colors flex-shrink-0"
                onMouseDown={(e) => startPanelDrag(e, 1)}
              />

              {/* Ask Assistant Section */}
              <div className="flex flex-col overflow-hidden bg-gray-800" style={{ height: `${panelHeights[2]}%` }}>
                <div
                  className="p-4 flex justify-between items-center cursor-pointer flex-shrink-0"
                  onClick={() => setPanelHeights(panelHeights[2] > 10 ? [45, 45, 10] : [30, 30, 40])}
                >
                  <h2 className="text-lg font-bold flex items-center space-x-2">
                    <Sparkles className="h-5 w-5 text-purple-400" />
                    <span>Ask Assistant</span>
                  </h2>
                  {panelHeights[2] > 10 ? <ChevronDown /> : <ChevronUp />}
                </div>

                {panelHeights[2] > 10 && (
                  <div className="flex-1 p-4 pt-0 overflow-y-auto">
                    <textarea
                      value={geminiQuery}
                      onChange={(e) => setGeminiQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault(); // Prevent adding a new line
                          handleAskGemini(); // Submit the query
                        }
                      }}
                      className="w-full bg-gray-700 border border-gray-600 rounded p-2 text-white text-sm"
                      rows={2}
                      placeholder="Ask Assistant to explain, refactor, or optimize..."
                    />
                    <button
                      onClick={handleAskGemini}
                      className="mt-2 w-full bg-purple-600 hover:bg-purple-700 px-3 py-2 rounded flex items-center justify-center space-x-2 transition text-sm"
                      disabled={geminiLoading}
                    >
                      <span>{geminiLoading ? 'Thinking...' : 'Ask Assistant'}</span>
                    </button>

                    {geminiLoading && <div className="mt-2 text-center">Loading...</div>}
                    {geminiError && <div className="mt-2 p-2 bg-red-900/50 text-red-400 rounded">{geminiError}</div>}
                    {geminiResponse && (
                      <div className="mt-2 bg-gray-700 rounded p-2 space-y-2">
                        <div>
                          <h3 className="font-bold">Summary:</h3>
                          <p className="text-sm">{geminiResponse.summary}</p>
                        </div>
                        <div>
                          <h3 className="font-bold">New Code:</h3>
                          <pre className="bg-gray-800 border border-gray-600 rounded p-2 text-sm overflow-auto">
                            <code>{geminiResponse.newCode}</code>
                          </pre>
                        </div>
                        <button
                          onClick={handleAcceptCode}
                          className="w-full bg-green-600 hover:bg-green-700 py-2 rounded transition"
                        >
                          Accept Code
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Share Modal */}
        {showShareModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
              <h2 className="text-xl font-bold mb-4">Share Project</h2>

              {shareUrl ? (
                <div className="space-y-4">
                  <p className="text-gray-300 text-sm">
                    Anyone with this link can view your project:
                  </p>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={shareUrl}
                      readOnly
                      className="flex-1 bg-gray-700 border border-gray-600 rounded px-3 py-2 text-sm"
                    />
                    <button
                      onClick={copyShareUrl}
                      className="bg-blue-600 hover:bg-blue-700 px-3 py-2 rounded transition flex items-center space-x-1"
                    >
                      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-gray-300 text-sm">
                    Generate a shareable link for this project:
                  </p>
                  <button
                    onClick={generateShareToken}
                    className="w-full bg-green-600 hover:bg-green-700 py-2 rounded transition"
                  >
                    Generate Share Link
                  </button>
                </div>
              )}

              <div className="flex justify-end mt-6">
                <button
                  onClick={() => setShowShareModal(false)}
                  className="px-4 py-2 text-gray-400 hover:text-white transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Submission Modal */}
        {showSubmissionModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">Submit Assignment</h2>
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
                    Assignment Title *
                  </label>
                  <input
                    type="text"
                    value={submissionData.title}
                    onChange={(e) => setSubmissionData({ ...submissionData, title: e.target.value })}
                    placeholder="e.g., Binary Search Implementation"
                    className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white placeholder-gray-400"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Select Batch *
                  </label>
                  <select
                    value={submissionData.batchId}
                    onChange={(e) => setSubmissionData({ ...submissionData, batchId: e.target.value })}
                    className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                  >
                    <option value="">Choose a batch...</option>
                    {batches.map((batch) => (
                      <option key={batch.id} value={batch.id}>
                        {batch.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Commit Message (optional)
                  </label>
                  <textarea
                    value={submissionData.commitMessage}
                    onChange={(e) => setSubmissionData({ ...submissionData, commitMessage: e.target.value })}
                    placeholder="Describe your changes..."
                    rows={3}
                    className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white placeholder-gray-400"
                  />
                </div>

                <div className="bg-gray-700/50 rounded p-3 text-sm text-gray-300">
                  <p className="font-medium mb-1">Submission Details:</p>
                  <p>Language: <span className="text-white capitalize">{language}</span></p>
                  <p>Lines of Code: <span className="text-white">{code.split('\n').length}</span></p>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowSubmissionModal(false)}
                  className="px-4 py-2 text-gray-400 hover:text-white transition"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmission}
                  disabled={submitting || !submissionData.title || !submissionData.batchId}
                  className="px-6 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-600/50 text-white rounded transition flex items-center space-x-2"
                >
                  <Send className="h-4 w-4" />
                  <span>{submitting ? 'Submitting...' : 'Submit Code'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}