'use client';

import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { LogOut, Code, Users, FileText, BookOpen, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function Dashboard() {
  const { user, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  // Redirect to sign-in if not authenticated
  if (!user) {
    window.location.href = '/sign-in?redirect=/dashboard';
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-white text-xl">Redirecting to login...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      {/* Header */}
      <header className="bg-gray-800/50 backdrop-blur-sm border-b border-gray-700">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link href="/" className="flex items-center space-x-3">
              <Code className="h-8 w-8 text-blue-400" />
              <div>
                <h1 className="text-xl font-bold text-white">Codelinkr</h1>
                <p className="text-sm text-gray-400">
                  {user.role === 'student' ? 'Student Dashboard' : 'Professor Dashboard'}
                </p>
              </div>
            </Link>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-white text-right">
              <div className="font-medium">{user.name}</div>
              <div className="text-sm text-gray-400">{user.email}</div>
              {user.role === 'student' && (
                <div className="text-xs text-gray-500">PRN: {user.prn} | Roll: {user.rollNumber}</div>
              )}
            </div>
            <button
              onClick={logout}
              className="flex items-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {user.role === 'student' ? (
          <StudentDashboard user={user} />
        ) : (
          <ProfessorDashboard user={user} />
        )}
      </main>
    </div>
  );
}

function StudentDashboard({ user }: { user: any }) {
  return (
    <>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Welcome back, {user.name}!</h2>
        <p className="text-gray-400">Access your coding environment and track your submissions</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* IDE Access */}
        <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6 hover:border-blue-500 transition">
          <div className="flex items-center space-x-3 mb-4">
            <div className="h-12 w-12 bg-blue-600 rounded-lg flex items-center justify-center">
              <Code className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">Code Editor</h3>
              <p className="text-sm text-gray-400">Write & test code</p>
            </div>
          </div>
          <p className="text-gray-400 mb-4">
            Access the online IDE to write, test, and debug your programs with real-time execution.
          </p>
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/ide/javascript"
                className="text-center bg-yellow-600 hover:bg-yellow-700 text-white font-medium py-2 px-3 rounded text-sm transition"
              >
                JavaScript
              </Link>
              <Link
                href="/ide/python"
                className="text-center bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-3 rounded text-sm transition"
              >
                Python
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Link
                href="/ide/java"
                className="text-center bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-3 rounded text-sm transition"
              >
                Java
              </Link>
              <Link
                href="/ide/cpp"
                className="text-center bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-3 rounded text-sm transition"
              >
                C++
              </Link>
              <Link
                href="/ide/c"
                className="text-center bg-gray-600 hover:bg-gray-700 text-white font-medium py-2 px-3 rounded text-sm transition"
              >
                C
              </Link>
            </div>
          </div>
        </div>

        {/* Shared Projects */}
        {/* <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6 hover:border-green-500 transition">
          <div className="flex items-center space-x-3 mb-4">
            <div className="h-12 w-12 bg-green-600 rounded-lg flex items-center justify-center">
              <Users className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">Shared Projects</h3>
              <p className="text-sm text-gray-400">Collaborative coding</p>
            </div>
          </div>
          <p className="text-gray-400 mb-6">
            View and collaborate on shared code projects with your peers and professors.
          </p>
          <button className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-4 rounded-lg transition">
            View Shared
          </button>
        </div> */}

        {/* My Submissions */}
        <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6 hover:border-purple-500 transition">
          <div className="flex items-center space-x-3 mb-4">
            <div className="h-12 w-12 bg-purple-600 rounded-lg flex items-center justify-center">
              <FileText className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">My Submissions</h3>
              <p className="text-sm text-gray-400">Track progress</p>
            </div>
          </div>
          <p className="text-gray-400 mb-6">
            View your submitted assignments, grades, and feedback from professors.
          </p>
          <Link
            href="/submissions"
            className="w-full inline-block text-center bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 px-4 rounded-lg transition"
          >
            View Submissions
          </Link>
        </div>
      </div>

      {/* Recent Activity */}
      {/* <div className="mt-8 bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6">
        <h3 className="text-xl font-semibold text-white mb-4">Recent Activity</h3>
        <div className="text-center py-8">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-400">No recent submissions yet.</p>
          <p className="text-sm text-gray-500 mt-2">Start coding to see your activity here!</p>
        </div>
      </div> */}
    </>
  );
}

function ProfessorDashboard({ user }: { user: any }) {
  const [stats, setStats] = useState({
    totalBatches: 0,
    pendingReviews: 0,
    totalStudents: 0,
    totalSubmissions: 0
  });
  const [batches, setBatches] = useState<any[]>([]);
  const [recentSubmissions, setRecentSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateBatch, setShowCreateBatch] = useState(false);
  const [newBatch, setNewBatch] = useState({ name: '', description: '' });

  // Fetch professor stats
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch stats
        const statsResponse = await fetch('/api/professor/stats', {
          credentials: 'include'
        });
        if (statsResponse.ok) {
          const statsData = await statsResponse.json();
          setStats(statsData.stats);
        }

        // Fetch batches
        const batchesResponse = await fetch('/api/professor/batches', {
          credentials: 'include'
        });
        if (batchesResponse.ok) {
          const batchesData = await batchesResponse.json();
          setBatches(batchesData.batches);
        }

        // Fetch recent submissions
        const submissionsResponse = await fetch('/api/professor/submissions', {
          credentials: 'include'
        });
        if (submissionsResponse.ok) {
          const submissionsData = await submissionsResponse.json();
          setRecentSubmissions(submissionsData.submissions);
        }

      } catch (error) {
        console.error('Error fetching professor data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBatch.name.trim()) return;

    try {
      const response = await fetch('/api/professor/batches', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(newBatch)
      });

      if (response.ok) {
        // Refresh batches data
        const batchesResponse = await fetch('/api/professor/batches', {
          credentials: 'include'
        });
        if (batchesResponse.ok) {
          const batchesData = await batchesResponse.json();
          setBatches(batchesData.batches);
        }

        // Reset form and close modal
        setNewBatch({ name: '', description: '' });
        setShowCreateBatch(false);

        // Refresh stats
        const statsResponse = await fetch('/api/professor/stats', {
          credentials: 'include'
        });
        if (statsResponse.ok) {
          const statsData = await statsResponse.json();
          setStats(statsData.stats);
        }
      } else {
        alert('Failed to create batch');
      }
    } catch (error) {
      console.error('Error creating batch:', error);
      alert('Error creating batch');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white text-xl">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Welcome, Prof. {user.name}</h2>
        <p className="text-gray-400">Manage your batches and review student submissions</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
          <div className="text-2xl font-bold text-blue-400">{stats.totalBatches}</div>
          <div className="text-sm text-gray-400">Total Batches</div>
        </div>
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
          <div className="text-2xl font-bold text-green-400">{stats.pendingReviews}</div>
          <div className="text-sm text-gray-400">Pending Reviews</div>
        </div>
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
          <div className="text-2xl font-bold text-yellow-400">{stats.totalStudents}</div>
          <div className="text-sm text-gray-400">Total Students</div>
        </div>
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
          <div className="text-2xl font-bold text-purple-400">{stats.totalSubmissions}</div>
          <div className="text-sm text-gray-400">Submissions</div>
        </div>
      </div>

      {/* My Batches */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-white">My Batches</h3>
          <button 
            onClick={() => setShowCreateBatch(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
          >
            <Plus className="h-4 w-4" />
            <span>Add Batch</span>
          </button>
        </div>

        {batches.length === 0 ? (
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-8 text-center">
            <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-white mb-2">No Batches Yet</h4>
            <p className="text-gray-400 mb-4">Create your first batch to start managing student submissions</p>
            <button 
              onClick={() => setShowCreateBatch(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
            >
              Create Batch
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {batches.map((batch) => (
              <div key={batch.id} className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6 hover:border-blue-500 transition cursor-pointer">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="h-12 w-12 bg-blue-600 rounded-lg flex items-center justify-center">
                    <BookOpen className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-lg font-semibold text-white">{batch.name}</h4>
                    <p className="text-sm text-gray-400">{batch.studentCount} Students</p>
                  </div>
                </div>
                <p className="text-gray-400 mb-4">{batch.description || 'No description provided'}</p>
                <div className="flex items-center justify-between">
                  <div className="text-sm">
                    <div className="text-gray-400">Pending: <span className="text-yellow-400">{batch.pendingCount}</span></div>
                    <div className="text-gray-400">Completed: <span className="text-green-400">{batch.completedCount}</span></div>
                    <div className="text-gray-400">Total: <span className="text-blue-400">{batch.totalSubmissions}</span></div>
                  </div>
                  <Link
                    href={`/professor/batch/${batch.id}`}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition text-sm"
                  >
                    Manage
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Submissions */}
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6">
        <h3 className="text-xl font-semibold text-white mb-6">Recent Submissions</h3>
        <div className="space-y-4">
          {recentSubmissions.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-400">No submissions yet</p>
            </div>
          ) : (
            recentSubmissions.map((submission) => (
              <div key={submission.id} className="flex items-center justify-between py-4 border-b border-gray-700 last:border-b-0">
                <div>
                  <div className="text-white font-medium">{submission.studentName} - {submission.title}</div>
                  <div className="text-sm text-gray-400">{submission.batchName} • {submission.timeAgo}</div>
                  {submission.aiMarks !== null && (
                    <div className="text-sm text-blue-400">AI Score: {submission.aiMarks}/10</div>
                  )}
                </div>
                <div className="flex items-center space-x-3">
                  <span className={`px-3 py-1 text-xs rounded-full ${
                    submission.status === 'submitted' 
                      ? 'bg-yellow-600 text-yellow-100' 
                      : submission.status === 'reviewing'
                      ? 'bg-blue-600 text-blue-100'
                      : 'bg-green-600 text-green-100'
                  }`}>
                    {submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}
                  </span>
                  <Link
                    href={`/professor/submission/${submission.id}`}
                    className="text-blue-400 hover:text-blue-300 text-sm"
                  >
                    Review
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Create Batch Modal */}
      {showCreateBatch && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-white">Create New Batch</h3>
              <button
                onClick={() => setShowCreateBatch(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleCreateBatch} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Batch Name *
                </label>
                <input
                  type="text"
                  value={newBatch.name}
                  onChange={(e) => setNewBatch({ ...newBatch, name: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., CSE Batch A - 2024"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  value={newBatch.description}
                  onChange={(e) => setNewBatch({ ...newBatch, description: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Brief description of the batch"
                  rows={3}
                />
              </div>
              
              <div className="flex items-center space-x-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg transition"
                >
                  Create Batch
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateBatch(false)}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 rounded-lg transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}