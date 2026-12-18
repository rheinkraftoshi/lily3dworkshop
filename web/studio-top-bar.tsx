import { Download, Upload } from 'lucide-react';

interface StudioTopBarProps {
  readOnlyMode: boolean;
  onExportGlb: () => void;
  onExportVrm: () => void;
  onImportVrm: () => void;
  onExitPreview: () => void;
  onCollapseMenus: () => void;
}

export function StudioTopBar({
  readOnlyMode,
  onExportGlb,
  onExportVrm,
  onImportVrm,
  onExitPreview,
  onCollapseMenus,
}: StudioTopBarProps) {
  return (
    <header className="fixed top-0 left-0 right-0 z-30 h-14 px-4 sm:px-6 flex items-center justify-between gap-4 bg-[#12161f] border-b border-[#232a38]">
      <a
        href="#workspace"
        onClick={(e) => {
          e.preventDefault();
          onCollapseMenus();
        }}
        className="text-base font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
      >
        Lily 3D Workshop
      </a>

      {readOnlyMode && (
        <span className="text-xs sm:text-sm text-slate-400 whitespace-nowrap truncate">
          Read-Only Preview
        </span>
      )}

      <div className="flex items-center gap-2 shrink-0">
        {readOnlyMode ? (
          <button
            type="button"
            onClick={onExitPreview}
            className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
          >
            Exit Preview
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={onImportVrm}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#1e2636] text-amber-400 hover:bg-[#273145] border border-amber-500/30 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Import VRM</span>
            </button>
            <button
              type="button"
              onClick={onExportGlb}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#1e2636] text-slate-200 hover:bg-[#273145] border border-[#2e394d] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export GLB</span>
            </button>
            <button
              type="button"
              onClick={onExportVrm}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export VRM</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
