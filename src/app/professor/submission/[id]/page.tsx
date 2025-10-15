'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  User, 
  Calendar, 
  Code, 
  Bot, 
  GraduationCap,
  Save,
  Eye,
  MessageSquare,
  CheckCircle,
  Clock,
  AlertCircle
} from 'lucide-react';
import Editor from '@monaco-editor/react';

interface Student {
  id: string;
  name: string;
  email: string;
  prn?: string;
  roll_number?: string;
}

interface Batch {
  id: string;
  name: string;
}

interface Submission {
  id: string;
  title: string;
  code: string;
  language: string;
  status: 'submitted' | 'reviewing' | 'completed';
  ai_marks: number | null;
  professor_marks: number | null;
  created_at: string;
  commit_message: string;
  student: Student;
  batch: Batch;
}

interface FeedbackItem {
  id: string;
  feedback_type: 'ai_evaluation' | 'professor_review' | 'status_change';
  content: string;
  marks: number | null;
  created_at: string;
}

export default function SubmissionReviewPage() {
  const { user, loading } = useAuth();
  const params = useParams();
  const router = useRouter();
  const submissionId = params.id as string;

  const [submission, setSubmission] = useState<Submission | null>(null);
  const [feedbackHistory, setFeedbackHistory] = useState<FeedbackItem[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Review form state
  const [professorMarks, setProfessorMarks] = useState<number>(0);
  const [feedback, setFeedback] = useState('');
  const [newStatus, setNewStatus] = useState<'submitted' | 'reviewing' | 'completed'>('reviewing');

  useEffect(() => {
    if (!loading && (!user || user.role !== 'professor')) {
      router.push('/sign-in?redirect=/dashboard');
      return;
    }

    if (user && submissionId) {
      fetchSubmissionData();
    }
  }, [user, loading, submissionId, router]);

  const fetchSubmissionData = async () => {
    try {
      setDataLoading(true);
      setError(null);

      const response = await fetch(`/api/professor/submission/${submissionId}`, {
        credentials: 'include'
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Submission not found');
        } else if (response.status === 403) {
          throw new Error('You do not have permission to view this submission');
        } else {
          throw new Error('Failed to load submission');
        }
      }

      const data = await response.json();
      setSubmission(data.submission);
      setFeedbackHistory(data.feedbackHistory);
      
      // Initialize form with current values
      setProfessorMarks(data.submission.professor_marks || 0);
      setNewStatus(data.submission.status);

    } catch (error) {
      console.error('Error fetching submission:', error);
      setError(error instanceof Error ? error.message : 'Failed to load submission');
    } finally {
      setDataLoading(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!feedback.trim() && professorMarks === (submission?.professor_marks || 0)) {
      alert('Please provide feedback or update the marks');
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`/api/professor/submission/${submissionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          marks: professorMarks,
          feedback: feedback.trim(),
          status: newStatus
        })
      });

      if (response.ok) {
        alert('Review submitted successfully!');
        setFeedback('');
        // Refresh submission data
        fetchSubmissionData();
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Failed to submit review');
      }
    } catch (error) {
      console.error('Error submitting review:', error);
      alert('Error submitting review');
    } finally {
      setSaving(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted':
        return 'bg-yellow-600 text-yellow-100';
      case 'reviewing':
        return 'bg-blue-600 text-blue-100';
      case 'completed':
        return 'bg-green-600 text-green-100';
      default:
        return 'bg-gray-600 text-gray-100';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'submitted':
        return <Clock className="h-4 w-4" />;
      case 'reviewing':
        return <AlertCircle className="h-4 w-4" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <Eye className="h-4 w-4" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (loading || dataLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading submission...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-400 text-xl mb-4">{error}</div>
          <Link
            href="/dashboard"
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-white text-xl">Submission not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      {/* Header */}
      <header className="bg-gray-800/50 backdrop-blur-sm border-b border-gray-700">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center space-x-4">
            <Link
              href={`/professor/batch/${submission.batch.id}`}
              className="text-gray-400 hover:text-white transition"
            >
              <ArrowLeft className="h-6 w-6" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-white">{submission.title}</h1>
              <div className="flex items-center space-x-4 text-sm text-gray-400">
                <span>{submission.batch.name}</span>
                <span>•</span>
                <span>{submission.student.name}</span>
                <span>•</span>
                <span>{submission.language}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8">
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Left Column - Code and Details */}
          <div className="xl:col-span-2 space-y-6">
            {/* Student Info */}
            <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                <User className="h-5 w-5" />
                <span>Student Information</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-gray-400">Name</div>
                  <div className="text-white font-medium">{submission.student.name}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-400">Email</div>
                  <div className="text-white">{submission.student.email}</div>
                </div>
                {submission.student.prn && (
                  <div>
                    <div className="text-sm text-gray-400">PRN</div>
                    <div className="text-white">{submission.student.prn}</div>
                  </div>
                )}
                {submission.student.roll_number && (
                  <div>
                    <div className="text-sm text-gray-400">Roll Number</div>
                    <div className="text-white">{submission.student.roll_number}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Submission Details */}
            <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                <Calendar className="h-5 w-5" />
                <span>Submission Details</span>
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Status:</span>
                  <span className={`px-3 py-1 text-xs rounded-full flex items-center space-x-1 ${getStatusColor(submission.status)}`}>
                    {getStatusIcon(submission.status)}
                    <span>{submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}</span>
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Submitted:</span>
                  <span className="text-white">{formatDate(submission.created_at)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Language:</span>
                  <span className="text-blue-400">{submission.language}</span>
                </div>
                {submission.commit_message && (
                  <div>
                    <div className="text-gray-400 mb-1">Commit Message:</div>
                    <div className="text-white bg-gray-700/50 rounded p-2 text-sm">
                      {submission.commit_message}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Code Editor */}
            <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                <Code className="h-5 w-5" />
                <span>Submitted Code</span>
              </h3>
              <div className="border border-gray-600 rounded-lg overflow-hidden">
                <Editor
                  height="500px"
                  language={submission.language === 'cpp' ? 'cpp' : submission.language}
                  value={submission.code}
                  theme="vs-dark"
                  options={{
                    readOnly: true,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    fontSize: 14,
                    lineNumbers: 'on',
                    renderLineHighlight: 'all',
                    tabSize: 2,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Right Column - Evaluation and Feedback */}
          <div className="space-y-6">
            {/* AI Evaluation */}
            <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                <Bot className="h-5 w-5 text-blue-400" />
                <span>AI Evaluation</span>
              </h3>
              {submission.ai_marks !== null ? (
                <div className="text-center">
                  <div className="text-4xl font-bold text-blue-400 mb-2">
                    {submission.ai_marks}/10
                  </div>
                  <div className="text-gray-400">AI Score</div>
                </div>
              ) : (
                <div className="text-center text-gray-400">
                  <div className="text-lg">No AI evaluation yet</div>
                </div>
              )}
            </div>

            {/* Professor Review Form */}
            <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                <GraduationCap className="h-5 w-5 text-green-400" />
                <span>Your Review</span>
              </h3>
              
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Marks (0-10)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={professorMarks}
                    onChange={(e) => setProfessorMarks(parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Status
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as 'submitted' | 'reviewing' | 'completed')}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="submitted">Submitted</option>
                    <option value="reviewing">Reviewing</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Feedback
                  </label>
                  <textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={4}
                    placeholder="Provide feedback on the code quality, logic, and improvements..."
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white py-2 rounded-lg transition"
                >
                  <Save className="h-4 w-4" />
                  <span>{saving ? 'Saving...' : 'Submit Review'}</span>
                </button>
              </form>

              {submission.professor_marks !== null && (
                <div className="mt-4 pt-4 border-t border-gray-600">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-400">
                      {submission.professor_marks}/10
                    </div>
                    <div className="text-gray-400 text-sm">Current Score</div>
                  </div>
                </div>
              )}
            </div>

            {/* Feedback History */}
            <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                <MessageSquare className="h-5 w-5" />
                <span>Feedback History</span>
              </h3>
              
              {feedbackHistory.length === 0 ? (
                <div className="text-center text-gray-400 py-4">
                  No feedback yet
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {feedbackHistory.map((feedback) => (
                    <div key={feedback.id} className="bg-gray-700/50 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          {feedback.feedback_type === 'ai_evaluation' ? (
                            <Bot className="h-4 w-4 text-blue-400" />
                          ) : (
                            <GraduationCap className="h-4 w-4 text-green-400" />
                          )}
                          <span className="text-sm font-medium text-white">
                            {feedback.feedback_type === 'ai_evaluation' ? 'AI Evaluation' : 'Professor Review'}
                          </span>
                        </div>
                        {feedback.marks !== null && (
                          <span className="text-sm text-gray-300">
                            {feedback.marks}/10
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-gray-300 mb-1">
                        {feedback.content}
                      </div>
                      <div className="text-xs text-gray-500">
                        {formatDate(feedback.created_at)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}