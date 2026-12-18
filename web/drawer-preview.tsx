import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { PreviewSession } from '../shared-contracts/scene-types';

interface DrawerPreviewProps {
  session: PreviewSession | null;
  onGenerateSession: (mode: 'interactive' | 'readonly') => void;
  onOpenPreviewUrl: (url: string) => void;
}

export function DrawerPreview({ session, onGenerateSession, onOpenPreviewUrl }: DrawerPreviewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!session) return;
    await navigator.clipboard.writeText(session.url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-300 leading-relaxed">
        Generate a shareable snapshot URL for inspecting this scene in interactive or read-only mode.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => onGenerateSession('readonly')} className="px-3 py-2 text-xs font-medium bg-amber-500 text-slate-950 hover:bg-amber-400 rounded-lg">
          Read-Only Link
        </button>
        <button type="button" onClick={() => onGenerateSession('interactive')} className="px-3 py-2 text-xs font-medium bg-[#1c2230] hover:bg-[#252d3e] border border-[#2c3547] text-slate-100 rounded-lg">
          Interactive Link
        </button>
      </div>
      {session && (
        <div className="p-3 bg-[#0e1219] border border-[#283040] rounded-lg space-y-2.5">
          <div className="text-xs text-slate-300">
            Mode: <span className="font-medium text-slate-100 capitalize">{session.mode}</span> · Expires in 30 min
          </div>
          <div className="p-2 bg-[#141923] border border-[#232a38] rounded text-[11px] text-slate-300 font-mono-tabular break-all max-h-24 overflow-y-auto">
            {session.url}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={handleCopy} className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1c2230] hover:bg-[#252d3e] border border-[#2c3547] rounded-lg text-slate-200">
              {copied ? <><Check className="w-3.5 h-3.5 text-emerald-400" /><span>Copied</span></> : <><Copy className="w-3.5 h-3.5" /><span>Copy URL</span></>}
            </button>
            <button type="button" onClick={() => onOpenPreviewUrl(session.url)} className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1c2230] hover:bg-[#252d3e] border border-[#2c3547] rounded-lg text-slate-200">
              <ExternalLink className="w-3.5 h-3.5" /><span>Open View</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
