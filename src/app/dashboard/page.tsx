'use client';

import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { LogOut, Code, Users, FileText, BookOpen, Plus } from 'lucide-react';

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
        <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6 hover:border-green-500 transition">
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
        </div>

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
      <div className="mt-8 bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6">
        <h3 className="text-xl font-semibold text-white mb-4">Recent Activity</h3>
        <div className="text-center py-8">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-400">No recent submissions yet.</p>
          <p className="text-sm text-gray-500 mt-2">Start coding to see your activity here!</p>
        </div>
      </div>
    </>
  );
}

function ProfessorDashboard({ user }: { user: any }) {
  return (
    <>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Welcome, Prof. {user.name}</h2>
        <p className="text-gray-400">Manage your batches and review student submissions</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
          <div className="text-2xl font-bold text-blue-400">4</div>
          <div className="text-sm text-gray-400">Total Batches</div>
        </div>
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
          <div className="text-2xl font-bold text-green-400">12</div>
          <div className="text-sm text-gray-400">Pending Reviews</div>
        </div>
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
          <div className="text-2xl font-bold text-yellow-400">45</div>
          <div className="text-sm text-gray-400">Total Students</div>
        </div>
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
          <div className="text-2xl font-bold text-purple-400">89</div>
          <div className="text-sm text-gray-400">Submissions</div>
        </div>
      </div>

      {/* My Batches */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-white">My Batches</h3>
          <button className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition">
            <Plus className="h-4 w-4" />
            <span>Add Batch</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Sample Batch Cards */}
          {[
            { name: 'CSE Batch A - 2024', students: 25, pending: 3, description: 'Computer Science Engineering Batch A' },
            { name: 'CSE Batch B - 2024', students: 23, pending: 5, description: 'Computer Science Engineering Batch B' },
            { name: 'IT Batch - 2024', students: 20, pending: 2, description: 'Information Technology Batch' },
            { name: 'Data Structures Lab', students: 30, pending: 2, description: 'Advanced Data Structures Laboratory' },
          ].map((batch, index) => (
            <div key={index} className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6 hover:border-blue-500 transition cursor-pointer">
              <div className="flex items-center space-x-3 mb-4">
                <div className="h-12 w-12 bg-blue-600 rounded-lg flex items-center justify-center">
                  <BookOpen className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-white">{batch.name}</h4>
                  <p className="text-sm text-gray-400">{batch.students} Students</p>
                </div>
              </div>
              <p className="text-gray-400 mb-4">{batch.description}</p>
              <div className="flex items-center justify-between">
                <div className="text-sm">
                  <div className="text-gray-400">Pending Reviews: <span className="text-yellow-400">{batch.pending}</span></div>
                  <div className="text-gray-400">Completed: <span className="text-green-400">{batch.students - batch.pending}</span></div>
                </div>
                <Link
                  href={`/professor/batch/${index + 1}`}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition text-sm"
                >
                  Manage
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Submissions */}
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6">
        <h3 className="text-xl font-semibold text-white mb-6">Recent Submissions</h3>
        <div className="space-y-4">
          {[
            { student: 'John Doe', assignment: 'Binary Search Implementation', batch: 'CSE Batch A - 2024', time: '2 hours ago', status: 'pending' },
            { student: 'Jane Smith', assignment: 'Sorting Algorithms', batch: 'CSE Batch B - 2024', time: '4 hours ago', status: 'reviewed' },
            { student: 'Mike Johnson', assignment: 'Linked List Operations', batch: 'IT Batch - 2024', time: '1 day ago', status: 'completed' },
          ].map((submission, index) => (
            <div key={index} className="flex items-center justify-between py-4 border-b border-gray-700 last:border-b-0">
              <div>
                <div className="text-white font-medium">{submission.student} - {submission.assignment}</div>
                <div className="text-sm text-gray-400">{submission.batch} • {submission.time}</div>
              </div>
              <div className="flex items-center space-x-3">
                <span className={`px-3 py-1 text-xs rounded-full ${
                  submission.status === 'pending' 
                    ? 'bg-yellow-600 text-yellow-100' 
                    : submission.status === 'reviewed'
                    ? 'bg-blue-600 text-blue-100'
                    : 'bg-green-600 text-green-100'
                }`}>
                  {submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}
                </span>
                <button className="text-blue-400 hover:text-blue-300 text-sm">
                  Review
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}