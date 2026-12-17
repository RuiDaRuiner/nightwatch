import { useMemo, useState } from 'react';
import { Search, Server } from 'lucide-react';
import { AssetCriticality } from '../../game/soc/types';
import { useNightwatchStore } from '../../game/store';

interface SocAssetsTabProps {
  selectedAssetId: string;
  onSelectAsset: (id: string) => void;
  onOpenAlert: (alertId: string) => void;
}

export function SocAssetsTab({
  selectedAssetId,
  onSelectAsset,
  onOpenAlert,
}: SocAssetsTabProps) {
  const assets = useNightwatchStore((s) => s.soc.assets);
  const alerts = useNightwatchStore((s) => s.soc.alerts);

  const [query, setQuery] = useState('');
  const [critFilter, setCritFilter] = useState<'All' | AssetCriticality>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assets.filter((a) => {
      if (critFilter !== 'All' && a.criticality !== critFilter) return false;
      if (!q) return true;
      return (
        a.id.toLowerCase().includes(q) ||
        a.hostname.toLowerCase().includes(q) ||
        a.department.toLowerCase().includes(q) ||
        a.owner.toLowerCase().includes(q)
      );
    });
  }, [assets, query, critFilter]);

  const activeAsset = assets.find((a) => a.id === selectedAssetId) ?? filtered[0];
  const assetAlerts = activeAsset
    ? alerts.filter((al) => al.assetId === activeAsset.id)
    : [];

  return (
    <div className="grid h-full grid-cols-1 overflow-hidden md:grid-cols-12">
      <aside className="flex flex-col border-b border-teal-900/60 bg-[#070d11] md:col-span-5 md:border-b-0 md:border-r overflow-hidden">
        <div className="space-y-2 border-b border-slate-800 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search asset ID, owner, or department..."
              className="w-full rounded border border-slate-700 bg-[#050a0d] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-teal-400 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {(['All', 'Mission Critical', 'High', 'Medium'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCritFilter(c)}
                className={`rounded px-2 py-1 text-[11px] cursor-pointer ${
                  critFilter === c
                    ? 'bg-teal-500/20 text-teal-200 border border-teal-500/40'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 divide-y divide-slate-800/70 overflow-y-auto">
          {filtered.map((asset) => (
            <button
              key={asset.id}
              type="button"
              onClick={() => onSelectAsset(asset.id)}
              className={`w-full px-4 py-3 text-left text-xs cursor-pointer ${
                activeAsset?.id === asset.id ? 'bg-teal-950/45' : 'hover:bg-slate-900/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tabular font-semibold text-teal-300">
                  {asset.id}
                </span>
                <span
                  className={`text-[11px] ${
                    asset.riskState === 'Under Investigation'
                      ? 'text-rose-300'
                      : asset.riskState === 'Elevated'
                        ? 'text-amber-300'
                        : 'text-slate-400'
                  }`}
                >
                  {asset.operatingStatus} · {asset.riskState}
                </span>
              </div>
              <div className="mt-1 font-medium text-slate-100">{asset.hostname}</div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                {asset.department} · {asset.criticality}
              </div>
            </button>
          ))}
        </div>
      </aside>

      <main className="overflow-y-auto bg-[#081014] p-5 md:col-span-7">
        {activeAsset && (
          <div className="space-y-5 text-xs">
            <div className="border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2 text-teal-300">
                <Server className="h-4 w-4" />
                <span className="font-mono-tabular font-semibold">{activeAsset.id}</span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-300">{activeAsset.assetType}</span>
              </div>
              <h2 className="mt-1 font-mono-tabular text-base font-semibold text-slate-100">
                {activeAsset.hostname}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded border border-slate-800 bg-[#0b1318] p-4">
              <div>
                <div className="text-slate-400">Business Owner</div>
                <div className="mt-0.5 text-slate-100">{activeAsset.owner}</div>
              </div>
              <div>
                <div className="text-slate-400">Department / Location</div>
                <div className="mt-0.5 text-slate-100">
                  {activeAsset.department} · {activeAsset.location}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Criticality & Data</div>
                <div className="mt-0.5 text-amber-200">
                  {activeAsset.criticality} · {activeAsset.dataSensitivity}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Exposure & Status</div>
                <div className="mt-0.5 text-slate-100">
                  {activeAsset.exposure} · {activeAsset.operatingStatus}
                </div>
              </div>
            </div>

            <div className="rounded border border-teal-900/60 bg-[#0a1417] p-4">
              <div className="font-semibold text-teal-300">Operational Baseline Notes</div>
              <p className="mt-1.5 text-sm text-slate-200 leading-relaxed">
                {activeAsset.baselineNotes}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded border border-slate-800 bg-[#0b1318] p-3.5">
                <div className="font-semibold text-slate-300">Security Controls</div>
                <ul className="mt-2 space-y-1 text-slate-300">
                  {activeAsset.securityControls.map((c) => (
                    <li key={c}>· {c}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded border border-slate-800 bg-[#0b1318] p-3.5">
                <div className="font-semibold text-slate-300">Dependencies</div>
                {activeAsset.dependencies.length === 0 ? (
                  <p className="mt-2 text-slate-500">No upstream dependencies.</p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {activeAsset.dependencies.map((dep) => (
                      <button
                        key={dep}
                        type="button"
                        onClick={() => onSelectAsset(dep)}
                        className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono-tabular text-teal-300 hover:border-teal-400 cursor-pointer"
                      >
                        {dep}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="mb-2 font-semibold text-slate-300">
                Alerts Targeting This Asset ({assetAlerts.length})
              </div>
              {assetAlerts.length === 0 ? (
                <div className="text-slate-500">No alerts associated with {activeAsset.id}.</div>
              ) : (
                <div className="space-y-1.5">
                  {assetAlerts.map((al) => (
                    <button
                      key={al.id}
                      type="button"
                      onClick={() => onOpenAlert(al.id)}
                      className="flex w-full items-center justify-between rounded border border-slate-800 bg-[#0b1318] px-3 py-2 text-left hover:border-teal-500/50 cursor-pointer"
                    >
                      <span>
                        <span className="font-mono-tabular font-semibold text-teal-300">
                          {al.id}
                        </span>{' '}
                        — {al.title}
                      </span>
                      <span className="text-slate-400">{al.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
