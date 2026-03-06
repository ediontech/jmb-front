import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Upload, Download, FileSpreadsheet, CheckCircle, AlertTriangle } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function BulkQuestionUpload() {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      const ext = selectedFile.name.split('.').pop().toLowerCase();
      if (['csv', 'xlsx', 'xls'].includes(ext)) {
        setFile(selectedFile);
        setResult(null);
      } else {
        toast.error("Please upload a CSV or Excel file");
      }
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error("Please select a file");
      return;
    }

    setUploading(true);
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post(`${API}/admin/questions/bulk-upload`, formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      setResult(response.data);
      toast.success(`Successfully uploaded ${response.data.inserted} questions!`);
      setFile(null);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const downloadTemplate = () => {
    const csvContent = `exam_id,topic_id,question_number,content,option_a,option_b,option_c,option_d,correct_option
1,1,1,"What is 2 + 2?","3","4","5","6","B"
1,1,2,"What is the capital of Nigeria?","Lagos","Abuja","Kano","Ibadan","B"
`;
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'question_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Bulk Question Upload</h1>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Upload Section */}
        <div className="bg-white rounded-lg border border-slate-200 p-6">
          <h2 className="text-xl font-bold mb-4">Upload Questions</h2>
          <p className="text-slate-600 mb-6">
            Upload CSV or Excel files with up to 1000+ questions at once.
          </p>

          <div className="mb-6">
            <label
              htmlFor="file-upload"
              className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors"
              data-testid="file-upload-area"
            >
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <Upload className="w-12 h-12 text-slate-400 mb-3" />
                <p className="mb-2 text-sm text-slate-600">
                  <span className="font-semibold">Click to upload</span> or drag and drop
                </p>
                <p className="text-xs text-slate-500">CSV or Excel (XLS, XLSX)</p>
                {file && (
                  <p className="mt-3 text-sm font-semibold text-emerald-700">
                    Selected: {file.name}
                  </p>
                )}
              </div>
              <input
                id="file-upload"
                type="file"
                className="hidden"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileChange}
                data-testid="file-input"
              />
            </label>
          </div>

          <Button
            className="w-full bg-emerald-700 hover:bg-emerald-800"
            onClick={handleUpload}
            disabled={!file || uploading}
            data-testid="upload-btn"
          >
            {uploading ? "Uploading..." : "Upload Questions"}
          </Button>

          {/* Upload Result */}
          {result && (
            <div className="mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded-lg" data-testid="upload-result">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-600 mt-0.5" />
                <div>
                  <p className="font-semibold text-emerald-900">{result.message}</p>
                  <p className="text-sm text-emerald-700 mt-1">
                    Inserted: {result.inserted} questions
                  </p>
                  {result.errors && result.errors.length > 0 && (
                    <div className="mt-3">
                      <p className="text-sm font-semibold text-orange-600 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        Some errors occurred:
                      </p>
                      <ul className="mt-2 text-xs text-slate-600 space-y-1">
                        {result.errors.map((err, idx) => (
                          <li key={idx}>• {err}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Template & Instructions */}
        <div className="bg-white rounded-lg border border-slate-200 p-6">
          <h2 className="text-xl font-bold mb-4">Template & Instructions</h2>

          <div className="mb-6">
            <Button
              variant="outline"
              className="w-full"
              onClick={downloadTemplate}
              data-testid="download-template-btn"
            >
              <Download className="w-4 h-4 mr-2" />
              Download CSV Template
            </Button>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Required Columns:</h3>
              <ul className="text-sm text-slate-600 space-y-1 list-disc list-inside">
                <li><code className="bg-slate-100 px-1 py-0.5 rounded">exam_id</code> - ID of the exam</li>
                <li><code className="bg-slate-100 px-1 py-0.5 rounded">question_number</code> - Question order (1, 2, 3...)</li>
                <li><code className="bg-slate-100 px-1 py-0.5 rounded">content</code> - Question text</li>
                <li><code className="bg-slate-100 px-1 py-0.5 rounded">option_a</code> - Option A text</li>
                <li><code className="bg-slate-100 px-1 py-0.5 rounded">option_b</code> - Option B text</li>
                <li><code className="bg-slate-100 px-1 py-0.5 rounded">option_c</code> - Option C text</li>
                <li><code className="bg-slate-100 px-1 py-0.5 rounded">option_d</code> - Option D text</li>
                <li><code className="bg-slate-100 px-1 py-0.5 rounded">correct_option</code> - A, B, C, or D</li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Optional Columns:</h3>
              <ul className="text-sm text-slate-600 space-y-1 list-disc list-inside">
                <li><code className="bg-slate-100 px-1 py-0.5 rounded">topic_id</code> - Topic ID (if categorizing)</li>
              </ul>
            </div>

            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4" />
                Pro Tips:
              </h3>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• You can upload 1000+ questions at once</li>
                <li>• Make sure exam_id exists before uploading</li>
                <li>• Use Excel for better formatting</li>
                <li>• Correct option must be A, B, C, or D</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
