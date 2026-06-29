import { useState } from 'react';
import { Download, FileText, ShieldAlert } from 'lucide-react';
import { BackendStatus } from '../components/dashboard/BackendStatus';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { toast } from '../components/ui/Toast';
import { downloadReportPdf } from '../lib/api';
import { formatDateTime } from '../lib/dates';

export default function ReportsPage() {
  const [loading, setLoading] = useState(false);
  const [lastDownloaded, setLastDownloaded] = useState<string | null>(null);

  const onDownload = async () => {
    setLoading(true);
    try {
      const blob = await downloadReportPdf();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `bot-admin-report-${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setLastDownloaded(new Date().toISOString());
      toast.success('Report downloaded', 'PDF report saved from active backend.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not download report PDF.';
      toast.error('Download failed', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-slate-950 dark:text-white">Reports</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Download the generated admin PDF report from your backend API.</p>
      </div>

      <BackendStatus />

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-slate-100 p-3 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                <FileText className="h-6 w-6" />
              </div>
              <div>
                <CardTitle>Admin PDF report</CardTitle>
                <CardDescription>Endpoint: /admin/report.pdf</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
              This button requests a non-JSON PDF response using the active backend server. If the active server fails with a network or availability error, the API client automatically tries the fallback server.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button onClick={onDownload} isLoading={loading} size="lg">
                <Download className="h-4 w-4" />
                Download PDF report
              </Button>
              {lastDownloaded ? <span className="text-sm text-slate-500 dark:text-slate-400">Last downloaded: {formatDateTime(lastDownloaded)}</span> : null}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Download safety</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
              <ShieldAlert className="h-5 w-5 flex-none" />
              <p className="text-sm leading-6">
                Unauthorized responses redirect to login. The report request uses session cookies only and never exposes backend secrets.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
