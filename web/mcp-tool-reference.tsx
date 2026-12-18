import { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Copy, Search } from 'lucide-react';
import {
  MCP_TOOL_CATALOG,
  MCP_TOOL_CATEGORIES,
  McpToolCategory,
} from '../shared-contracts/mcp-tool-catalog';

export function McpToolReference() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | McpToolCategory>('all');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [copiedTool, setCopiedTool] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const visibleTools = MCP_TOOL_CATALOG.filter((tool) => {
    const catOk = category === 'all' || tool.category === category;
    const textOk = !q || tool.name.toLowerCase().includes(q) || tool.summary.toLowerCase().includes(q);
    return catOk && textOk;
  });

  const handleCopyExample = async (toolName: string, example: Record<string, unknown>) => {
    await navigator.clipboard.writeText(JSON.stringify({ name: toolName, arguments: example }, null, 2));
    setCopiedTool(toolName);
    window.setTimeout(() => setCopiedTool((prev) => (prev === toolName ? null : prev)), 1600);
  };

  return (
    <section className="space-y-2.5 pt-2 border-t border-[#232a38]">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-slate-400">Complete MCP Toolset</h3>
        <span className="text-[11px] font-mono-tabular text-amber-300">{visibleTools.length}/{MCP_TOOL_CATALOG.length}</span>
      </div>

      <label className="relative block">
        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter MCP tools (parts, anime, eye, scene...)"
          className="w-full min-h-[36px] pl-8 pr-2.5 py-1 text-xs bg-[#0e1219] border border-[#283040] rounded-lg text-slate-100 placeholder:text-slate-500"
        />
      </label>

      <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
        {MCP_TOOL_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`min-h-[30px] px-2 py-1 text-[11px] font-medium rounded-md border whitespace-nowrap shrink-0 ${
              category === cat.id
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-[#0e1219] text-slate-300 border-[#232a38] hover:text-white'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
        {visibleTools.map((tool) => {
          const isOpen = expanded === tool.name;
          const copied = copiedTool === tool.name;
          return (
            <div key={tool.name} className="bg-[#0e1219] border border-[#232a38] rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => setExpanded(isOpen ? null : tool.name)}
                className="w-full px-2.5 py-2 flex items-start gap-2 text-left hover:bg-[#151b26]"
              >
                {isOpen
                  ? <ChevronDown className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                  : <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-mono-tabular font-medium text-amber-300 truncate">{tool.name}</div>
                  <div className="text-[11px] text-slate-300 leading-snug">{tool.summary}</div>
                </div>
              </button>
              {isOpen && (
                <div className="px-2.5 pb-2.5 pt-1 border-t border-[#1e2432] space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="font-mono-tabular truncate">args: {tool.params}</span>
                    <button
                      type="button"
                      onClick={() => void handleCopyExample(tool.name, tool.example)}
                      className="inline-flex items-center gap-1 text-amber-400 hover:text-amber-300 shrink-0"
                    >
                      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="p-2 text-[10px] bg-[#090c11] border border-[#232a38] rounded text-slate-300 font-mono-tabular overflow-x-auto">
                    {JSON.stringify(tool.example, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
