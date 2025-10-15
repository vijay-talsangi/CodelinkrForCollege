'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, CheckCircle, FileText, Star } from 'lucide-react';

interface Submission {
  id: string;
  title: string;
  batch_name: string;
  status: 'pending' | 'reviewed' | 'completed';
  ai_marks?: number;
  professor_marks?: number;
  professor_remarks?: string;
  created_at: string;
  language: string;
}

export default function Submissions() {
  const { user, loading } = useAuth();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(true);

  useEffect(() => {
    if (user?.role === 'student') {
      fetchSubmissions();
    }
  }, [user]);

  const fetchSubmissions = async () => {
    try {
      const response = await fetch('/api/submissions/my', {
        credentials: 'include',
      });
      
      if (response.ok) {
        const data = await response.json();
        setSubmissions(data.submissions);
      }
    } catch (error) {
      console.error('Failed to fetch submissions:', error);
    } finally {
      setLoadingSubmissions(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!user || user.role !== 'student') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-white text-xl">Access denied</div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-600 text-yellow-100';
      case 'reviewed': return 'bg-blue-600 text-blue-100';
      case 'completed': return 'bg-green-600 text-green-100';
      default: return 'bg-gray-600 text-gray-100';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'reviewed': return <FileText className="h-4 w-4" />;
      case 'completed': return <CheckCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      {/* Header */}
      <header className="bg-gray-800/50 backdrop-blur-sm border-b border-gray-700">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center space-x-4">
            <Link 
              href="/dashboard"
              className="flex items-center space-x-2 text-gray-400 hover:text-white transition"
            >
              <ArrowLeft className="h-5 w-5" />
              <span>Back to Dashboard</span>
            </Link>
            <div className="h-6 border-l border-gray-600"></div>
            <h1 className="text-2xl font-bold text-white">My Submissions</h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {loadingSubmissions ? (
          <div className="text-center text-white">
            <div className="text-xl">Loading submissions...</div>
          </div>
        ) : submissions.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">No submissions yet</h2>
            <p className="text-gray-400 mb-8">Start coding and submit your first assignment!</p>
            <Link 
              href="/ide/new"
              className="inline-flex items-center px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
            >
              <FileText className="h-5 w-5 mr-2" />
              Open IDE
            </Link>
          </div>
        ) : (
          <div className="grid gap-6">
            {submissions.map((submission) => (
              <div 
                key={submission.id}
                className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6 hover:border-purple-500 transition"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-2">{submission.title}</h3>
                    <div className="flex items-center space-x-4 text-sm text-gray-400">
                      <span>Batch: {submission.batch_name}</span>
                      <span>Language: {submission.language}</span>
                      <span>Submitted: {new Date(submission.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className={`px-3 py-1 text-xs rounded-full flex items-center space-x-1 ${getStatusColor(submission.status)}`}>
                      {getStatusIcon(submission.status)}
                      <span>{submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}</span>
                    </span>
                  </div>
                </div>

                {/* Marks and Feedback */}
                {(submission.ai_marks !== undefined || submission.professor_marks !== undefined) && (
                  <div className="bg-gray-700/50 rounded-lg p-4 mb-4">
                    <h4 className="text-white font-medium mb-3">Evaluation</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {submission.ai_marks !== undefined && (
                        <div className="flex items-center justify-between">
                          <span className="text-gray-400">AI Evaluation:</span>
                          <div className="flex items-center space-x-2">
                            <Star className="h-4 w-4 text-yellow-400" />
                            <span className="text-white font-medium">{submission.ai_marks}/10</span>
                          </div>
                        </div>
                      )}
                      {submission.professor_marks !== undefined && (
                        <div className="flex items-center justify-between">
                          <span className="text-gray-400">Professor Grade:</span>
                          <div className="flex items-center space-x-2">
                            <CheckCircle className="h-4 w-4 text-green-400" />
                            <span className="text-white font-medium">{submission.professor_marks}/10</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Professor Remarks */}
                {submission.professor_remarks && (
                  <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 mb-4">
                    <h4 className="text-blue-300 font-medium mb-2">Professor Feedback</h4>
                    <p className="text-gray-300">{submission.professor_remarks}</p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center justify-end space-x-3">
                  <Link
                    href={`/submissions/${submission.id}`}
                    className="px-4 py-2 text-blue-400 hover:text-blue-300 border border-blue-400 hover:border-blue-300 rounded-lg transition"
                  >
                    View Details
                  </Link>
                  <Link
                    href={`/ide/${submission.id}`}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
                  >
                    View Code
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}