'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Users, FileText, Clock, CheckCircle, AlertCircle, User, Calendar, Download } from 'lucide-react';
import * as XLSX from 'xlsx';

interface BatchDetails {
  id: string;
  name: string;
  description: string;
  created_at: string;
  professor_id: string;
}

interface Submission {
  id: string;
  title: string;
  status: 'submitted' | 'reviewing' | 'completed';
  ai_marks: number | null;
  professor_marks: number | null;
  created_at: string;
  studentName: string;
  studentEmail: string;
  language: string;
  timeAgo: string;
}

interface BatchStats {
  totalSubmissions: number;
  totalStudents: number;
  pendingSubmissions: number;
  completedSubmissions: number;
  averageAiScore: number;
  averageProfessorScore: number;
}

export default function BatchManagePage() {
  const { user, loading } = useAuth();
  const params = useParams();
  const router = useRouter();
  const batchId = params.id as string;

  const [batch, setBatch] = useState<BatchDetails | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [stats, setStats] = useState<BatchStats>({
    totalSubmissions: 0,
    totalStudents: 0,
    pendingSubmissions: 0,
    completedSubmissions: 0,
    averageAiScore: 0,
    averageProfessorScore: 0
  });
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'professor')) {
      router.push('/sign-in?redirect=/dashboard');
      return;
    }

    if (user && batchId) {
      fetchBatchData();
    }
  }, [user, loading, batchId, router]);

  const fetchBatchData = async () => {
    try {
      setDataLoading(true);
      setError(null);

      // Fetch batch details
      const batchResponse = await fetch(`/api/professor/batch/${batchId}`, {
        credentials: 'include'
      });

      if (!batchResponse.ok) {
        throw new Error('Failed to fetch batch details');
      }

      const batchData = await batchResponse.json();
      setBatch(batchData.batch);
      setSubmissions(batchData.submissions);
      setStats(batchData.stats);

    } catch (error) {
      console.error('Error fetching batch data:', error);
      setError('Failed to load batch data');
    } finally {
      setDataLoading(false);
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
        return <FileText className="h-4 w-4" />;
    }
  };

  const downloadExcel = async () => {
    try {
      // Fetch detailed submission data with student information
      const response = await fetch(`/api/professor/batch/${batchId}/export`, {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Failed to fetch export data');
      }

      const { submissionsGrouped, students } = await response.json();

      // Create a new workbook
      const workbook = XLSX.utils.book_new();

      // Create summary sheet first
      const summaryData = [{
        'Batch Name': batch?.name || 'N/A',
        'Description': batch?.description || 'N/A',
        'Total Students': stats.totalStudents,
        'Total Submissions': stats.totalSubmissions,
        'Pending Review': stats.pendingSubmissions,
        'Completed': stats.completedSubmissions,
        'Average AI Score': stats.averageAiScore ? stats.averageAiScore.toFixed(2) : 'N/A',
        'Average Professor Score': stats.averageProfessorScore ? stats.averageProfessorScore.toFixed(2) : 'N/A',
        'Total Assignments': Object.keys(submissionsGrouped).length,
        'Export Date': new Date().toLocaleString()
      }];

      const summarySheet = XLSX.utils.json_to_sheet(summaryData, { 
        header: ['Batch Name', 'Description', 'Total Students', 'Total Submissions', 'Pending Review', 'Completed', 'Average AI Score', 'Average Professor Score', 'Total Assignments', 'Export Date']
      });

      summarySheet['!cols'] = [
        { wch: 30 }, { wch: 40 }, { wch: 15 }, { wch: 18 }, 
        { wch: 15 }, { wch: 12 }, { wch: 18 }, { wch: 22 }, 
        { wch: 18 }, { wch: 20 }
      ];

      // Add summary sheet at the beginning
      XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');

      // Create a sheet for each assignment title
      Object.keys(submissionsGrouped).sort().forEach(title => {
        const assignmentSubmissions = submissionsGrouped[title];
        
        // Create array of data for this sheet
        const sheetData = assignmentSubmissions.map((submission: any) => {
          const studentInfo = students[submission.id] || {};
          
          return {
            'Student Name': studentInfo.name || 'N/A',
            'PRN': studentInfo.prn || 'N/A',
            'Roll No': studentInfo.rollNo || 'N/A',
            'AI Marks': submission.ai_marks !== null && submission.ai_marks !== undefined ? submission.ai_marks : 'Not Evaluated',
            'Professor Marks': submission.professor_marks !== null && submission.professor_marks !== undefined ? submission.professor_marks : 'Not Graded',
            'Status': submission.status.charAt(0).toUpperCase() + submission.status.slice(1),
            'Submitted Date': new Date(submission.created_at).toLocaleDateString(),
            'Language': submission.language.toUpperCase()
          };
        });

        // If no submissions, add a placeholder row
        if (sheetData.length === 0) {
          sheetData.push({
            'Student Name': 'No submissions',
            'PRN': '-',
            'Roll No': '-',
            'AI Marks': '-',
            'Professor Marks': '-',
            'Status': '-',
            'Submitted Date': '-',
            'Language': '-'
          });
        }

        // Create worksheet from data
        const worksheet = XLSX.utils.json_to_sheet(sheetData);

        // Set column widths
        worksheet['!cols'] = [
          { wch: 25 }, // Student Name
          { wch: 15 }, // PRN
          { wch: 10 }, // Roll No
          { wch: 12 }, // AI Marks
          { wch: 15 }, // Professor Marks
          { wch: 12 }, // Status
          { wch: 15 }, // Submitted Date
          { wch: 12 }  // Language
        ];

        // Sanitize sheet name (Excel has limitations on sheet names: max 31 chars, no special chars)
        let sanitizedTitle = title.substring(0, 31).replace(/[:\\\/\?\*\[\]]/g, '_');
        
        // Ensure unique sheet names
        let finalSheetName = sanitizedTitle;
        let counter = 1;
        while (workbook.SheetNames.includes(finalSheetName)) {
          finalSheetName = `${sanitizedTitle.substring(0, 28)}_${counter}`;
          counter++;
        }
        
        // Add worksheet to workbook
        XLSX.utils.book_append_sheet(workbook, worksheet, finalSheetName);
      });

      // Generate Excel file and trigger download
      const fileName = `${batch?.name.replace(/[:\\\/\?\*\[\]]/g, '_')}_Submissions.xlsx`;
      XLSX.writeFile(workbook, fileName);

    } catch (error) {
      console.error('Error downloading Excel:', error);
      alert('Failed to download Excel file. Please try again.');
    }
  };

  if (loading || dataLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading batch details...</div>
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      {/* Header */}
      <header className="bg-gray-800/50 backdrop-blur-sm border-b border-gray-700">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link
                href="/dashboard"
                className="text-gray-400 hover:text-white transition"
              >
                <ArrowLeft className="h-6 w-6" />
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-white">{batch?.name}</h1>
                <p className="text-gray-400">{batch?.description}</p>
              </div>
            </div>
            
            <button
              onClick={downloadExcel}
              className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition"
            >
              <Download className="h-5 w-5" />
              <span>Download Excel</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
            <div className="flex items-center space-x-3">
              <Users className="h-8 w-8 text-blue-400" />
              <div>
                <div className="text-2xl font-bold text-white">{stats.totalStudents}</div>
                <div className="text-sm text-gray-400">Students</div>
              </div>
            </div>
          </div>

          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
            <div className="flex items-center space-x-3">
              <FileText className="h-8 w-8 text-green-400" />
              <div>
                <div className="text-2xl font-bold text-white">{stats.totalSubmissions}</div>
                <div className="text-sm text-gray-400">Total Submissions</div>
              </div>
            </div>
          </div>

          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
            <div className="flex items-center space-x-3">
              <Clock className="h-8 w-8 text-yellow-400" />
              <div>
                <div className="text-2xl font-bold text-white">{stats.pendingSubmissions}</div>
                <div className="text-sm text-gray-400">Pending Review</div>
              </div>
            </div>
          </div>

          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
            <div className="flex items-center space-x-3">
              <CheckCircle className="h-8 w-8 text-purple-400" />
              <div>
                <div className="text-2xl font-bold text-white">{stats.completedSubmissions}</div>
                <div className="text-sm text-gray-400">Completed</div>
              </div>
            </div>
          </div>
        </div>

        {/* Average Scores */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-white mb-2">Average AI Score</h3>
            <div className="text-3xl font-bold text-blue-400">
              {stats.averageAiScore ? stats.averageAiScore.toFixed(1) : 'N/A'}/10
            </div>
            <div className="text-sm text-gray-400">Based on AI evaluations</div>
          </div>

          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-white mb-2">Average Professor Score</h3>
            <div className="text-3xl font-bold text-green-400">
              {stats.averageProfessorScore ? stats.averageProfessorScore.toFixed(1) : 'N/A'}/10
            </div>
            <div className="text-sm text-gray-400">Based on professor reviews</div>
          </div>
        </div>

        {/* Submissions List */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-white">All Submissions</h3>
            <div className="text-sm text-gray-400">
              {submissions.length} submission{submissions.length !== 1 ? 's' : ''}
            </div>
          </div>

          {submissions.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <div className="text-xl text-gray-400 mb-2">No submissions yet</div>
              <div className="text-gray-500">Students haven't submitted any code for this batch</div>
            </div>
          ) : (
            <div className="space-y-4">
              {submissions.map((submission) => (
                <div key={submission.id} className="bg-gray-700/50 border border-gray-600 rounded-lg p-4 hover:border-blue-500 transition">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <User className="h-5 w-5 text-gray-400" />
                        <div className="text-white font-medium">{submission.studentName}</div>
                        <span className="text-gray-400">•</span>
                        <div className="text-gray-400 text-sm">{submission.studentEmail}</div>
                      </div>
                      
                      <div className="text-lg font-semibold text-white mb-1">{submission.title}</div>
                      
                      <div className="flex items-center space-x-4 text-sm text-gray-400">
                        <div className="flex items-center space-x-1">
                          <Calendar className="h-4 w-4" />
                          <span>{submission.timeAgo}</span>
                        </div>
                        <div>Language: <span className="text-blue-400">{submission.language}</span></div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <span className={`px-3 py-1 text-xs rounded-full flex items-center space-x-1 ${getStatusColor(submission.status)}`}>
                        {getStatusIcon(submission.status)}
                        <span>{submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}</span>
                      </span>
                      
                      <Link
                        href={`/professor/submission/${submission.id}`}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition text-sm"
                      >
                        Review
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}