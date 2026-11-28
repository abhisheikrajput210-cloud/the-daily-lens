import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <BrandLogo compact />
            <p className="mt-2.5 text-sm font-medium text-slate-700">
              Read the News. Understand the Issue. Make Better Notes.
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              Free, structured Current Affairs notes and personal Study Desk for UPSC Civil Services and Indian competitive examinations.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Explore</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link to="/news" className="hover:text-[#EA580C]">Shared News Feed</Link></li>
              <li><Link to="/study-desk" className="hover:text-[#EA580C]">My Study Desk</Link></li>
              <li><Link to="/daily" className="hover:text-[#EA580C]">Daily Current Affairs</Link></li>
              <li><Link to="/subjects" className="hover:text-[#EA580C]">Subject-wise Notes</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Editorial Policy</h3>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              The Daily Lens publishes original educational summaries and exam-oriented analysis. Every news item and note credits and links to the original news publisher for full reporting.
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-200 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} The Daily Lens – Current Affairs &amp; Exam Notes</span>
          <span>Free &amp; Open Access for Students</span>
        </div>
      </div>
    </footer>
  );
}
