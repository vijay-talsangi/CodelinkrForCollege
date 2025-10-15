'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Editor } from '@monaco-editor/react';
import Link from 'next/link';

interface SubmissionData {
  id: string;
  title: string;
  code: string;
  language: string;
  status: 'submitted' | 'reviewing' | 'completed';
  ai_marks: number | null;
  professor_marks: number | null;
  created_at: string;
  commit_message: string;
  batch: {
    id: string;
    name: string;
    professor_id: string;
  };
  professor: {
    id: string;
    name: string;
    email: string;
  } | null;
}

interface FeedbackItem {
  id: string;
  feedback_type: string;
  content: string;
  marks: number | null;
  created_at: string;
}

export default function StudentSubmissionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const submissionId = params?.id as string;
  
  const [submission, setSubmission] = useState<SubmissionData | null>(null);
  const [feedbackHistory, setFeedbackHistory] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (submissionId) {
      fetchSubmissionDetails();
    }
  }, [submissionId]);

  const fetchSubmissionDetails = async () => {
    try {
      const response = await fetch(`/api/submissions/${submissionId}`);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Submission not found');
        } else if (response.status === 403) {
          throw new Error('Unauthorized to view this submission');
        }
        throw new Error('Failed to fetch submission');
      }
      
      const data = await response.json();
      setSubmission(data.submission);
      setFeedbackHistory(data.feedbackHistory || []);
    } catch (error) {
      console.error('Error fetching submission:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-300 bg-green-900/30 border border-green-700';
      case 'reviewing':
        return 'text-blue-300 bg-blue-900/30 border border-blue-700';
      default:
        return 'text-yellow-300 bg-yellow-900/30 border border-yellow-700';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Reviewed';
      case 'reviewing':
        return 'Under Review';
      default:
        return 'Submitted';
    }
  };

  const handleEditCode = () => {
    if (!submission) return;
    
    // Navigate to IDE with just the submission ID - much cleaner!
    router.push(`/ide/edit?submission=${submissionId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto"></div>
          <p className="mt-4 text-gray-300">Loading submission details...</p>
        </div>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-center">
          <div className="mb-4">
            <svg className="w-16 h-16 text-gray-400 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white mb-4">Submission Not Found</h1>
          <p className="text-gray-300 mb-6">The submission you're looking for doesn't exist or you don't have permission to view it.</p>
          <Link
            href="/dashboard"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Back to Dashboard
          </Link>
        </div>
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
                href="/submissions"
                className="flex items-center text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Back to Submissions
              </Link>
              <div className="h-6 border-l border-gray-600"></div>
              <div>
                <h1 className="text-2xl font-bold text-white">{submission.title}</h1>
                <p className="text-gray-400">{submission.batch.name}</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(submission.status)}`}>
                {getStatusText(submission.status)}
              </span>
              <button
                onClick={handleEditCode}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                <span>Edit & Resubmit</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Submission Code */}
            <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-white">Your Code</h2>
                <span className="text-sm text-gray-400">Language: {submission.language}</span>
              </div>
              <div className="border rounded-lg overflow-hidden">
                <Editor
                  height="400px"
                  defaultLanguage={submission.language.toLowerCase()}
                  value={submission.code}
                  theme="vs-dark"
                  options={{
                    readOnly: true,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    fontSize: 14,
                    lineNumbers: 'on',
                    wordWrap: 'on',
                  }}
                />
              </div>
            </div>

            {/* Professor Feedback */}
            {submission.professor_marks !== null && (
              <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6">
                <h2 className="text-xl font-semibold text-white mb-4">Professor Feedback</h2>
                <div className="space-y-4">
                  <div className="flex items-center space-x-4">
                    <span className="text-sm font-medium text-gray-400">Score:</span>
                    <div className="flex items-center space-x-2">
                      <span className="text-2xl font-bold text-green-400">{submission.professor_marks}</span>
                      <span className="text-gray-500">/10</span>
                    </div>
                  </div>
                  {feedbackHistory.length > 0 && (
                    <div>
                      <span className="text-sm font-medium text-gray-400">Latest Feedback:</span>
                      <div className="mt-2 space-y-3">
                        {feedbackHistory.slice(0, 1).map((feedback) => (
                          <div key={feedback.id} className="bg-gray-700/50 p-4 rounded-lg">
                            <p className="text-gray-300">{feedback.content}</p>
                            <p className="text-xs text-gray-500 mt-2">
                              {formatDate(feedback.created_at)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* AI Evaluation */}
            {submission.ai_marks && (
              <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6">
                <h2 className="text-xl font-semibold text-white mb-4">AI Evaluation</h2>
                <div className="flex items-center space-x-4">
                  <span className="text-sm font-medium text-gray-400">AI Score:</span>
                  <div className="flex items-center space-x-2">
                    <span className="text-2xl font-bold text-blue-400">{submission.ai_marks}</span>
                    <span className="text-gray-500">/10</span>
                  </div>
                </div>
              </div>
            )}

            {/* Feedback History */}
            {feedbackHistory.length > 1 && (
              <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6">
                <h2 className="text-xl font-semibold text-white mb-4">Feedback History</h2>
                <div className="space-y-4">
                  {feedbackHistory.slice(1).map((feedback) => (
                    <div key={feedback.id} className="border-l-4 border-blue-500 pl-4">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-sm font-medium text-white">
                          {feedback.feedback_type === 'professor_review' ? 'Professor' : 'AI'} Feedback
                        </span>
                        <span className="text-xs text-gray-500">{formatDate(feedback.created_at)}</span>
                      </div>
                      <p className="text-sm text-gray-300 mb-1">{feedback.content}</p>
                      {feedback.marks && (
                        <span className="text-sm font-medium text-blue-400">Score: {feedback.marks}/10</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Submission Info */}
            <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Submission Details</h3>
              <div className="space-y-3">
                <div>
                  <span className="text-sm font-medium text-gray-400">Batch:</span>
                  <p className="text-white">{submission.batch.name}</p>
                </div>
                {submission.professor && (
                  <div>
                    <span className="text-sm font-medium text-gray-400">Professor:</span>
                    <p className="text-white">{submission.professor.name}</p>
                  </div>
                )}
                <div>
                  <span className="text-sm font-medium text-gray-400">Submitted:</span>
                  <p className="text-white">{formatDate(submission.created_at)}</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-400">Status:</span>
                  <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${getStatusColor(submission.status)}`}>
                    {getStatusText(submission.status)}
                  </span>
                </div>
                {submission.commit_message && (
                  <div>
                    <span className="text-sm font-medium text-gray-400">Commit Message:</span>
                    <p className="text-white text-sm">{submission.commit_message}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Scores Summary */}
            <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Scores</h3>
              <div className="space-y-4">
                {submission.ai_marks && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-400">AI Score:</span>
                    <span className="text-lg font-bold text-blue-400">{submission.ai_marks}/10</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-400">Professor Score:</span>
                  <span className="text-lg font-bold text-green-400">
                    {submission.professor_marks !== null ? `${submission.professor_marks}/10` : 'Pending'}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Actions</h3>
              <div className="space-y-3">
                <button
                  onClick={handleEditCode}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  <span>Edit & Resubmit</span>
                </button>
                
                <Link
                  href="/submissions"
                  className="w-full px-4 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700/50 transition-colors flex items-center justify-center space-x-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5a2 2 0 012-2h2a2 2 0 012 2v2H8V5z" />
                  </svg>
                  <span>View All Submissions</span>
                </Link>
              </div>
            </div>

            {/* Help */}
            {submission.professor_marks === null && (
              <div className="bg-blue-900/30 border border-blue-700 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <svg className="w-5 h-5 text-blue-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <h4 className="text-sm font-medium text-blue-300">Waiting for Review</h4>
                    <p className="text-sm text-blue-200 mt-1">
                      Your submission is pending professor review. You can still edit and resubmit your code if needed.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}