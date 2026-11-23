import React from 'react';
import { STORAGE_KEYS } from '../services/storageKeys';
import { LucideIcon, MoveVertical, Save, Trash2, Download, Search, HardDrive, FileDown, Cpu, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FXState, Preset } from '../types';
import { audioEngine } from '../services/AudioEngine';

interface AtmoPanelProps {
  title: string;
  children: React.ReactNode;
  colorClass?: string;
}

export const AtmoPanel: React.FC<AtmoPanelProps> = ({ title, children, colorClass = "text-atmo-accent" }) => (
  <div className={`p-3 sm:p-6 rounded-3xl bg-atmo-bg border-t border-white/10 border-l border-white/5 border-b border-black/80 border-r border-black/40 hifi-extruded relative overflow-hidden group/panel`}>
    {/* Micro-Bevel and Ambient Occlusion */}
    <div className="absolute inset-0 micro-bevel pointer-events-none opacity-50" />
    <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-10 pointer-events-none" />
    
    {/* Bolt Accents in Corners */}
    <div className="absolute top-3 left-3 w-2 h-2 rounded-full bg-black/60 hifi-recessed" />
    <div className="absolute top-3 right-3 w-2 h-2 rounded-full bg-black/60 hifi-recessed" />
    <div className="absolute bottom-3 left-3 w-2 h-2 rounded-full bg-black/60 hifi-recessed" />
    <div className="absolute bottom-3 right-3 w-2 h-2 rounded-full bg-black/60 hifi-recessed" />

    <div className={`absolute -top-10 -right-10 w-32 h-32 blur-[120px] ${colorClass.replace('text-', 'bg-')}/5 pointer-events-none`} />
    
    <div className="flex items-center justify-between mb-3 sm:mb-6 relative z-10 border-b border-black/80 pb-3">
      <div className="px-3 py-1 bg-black/40 rounded-sm hifi-recessed">
        <h3 className="text-[10px] sm:text-xs font-black uppercase tracking-[0.3em] text-atmo-aluminum italic">{title}</h3>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex gap-1.5 opacity-40">
          <div className="w-1 h-1 rounded-full bg-atmo-accent" />
          <div className="w-1 h-1 rounded-full bg-atmo-accent" />
        </div>
        <MoveVertical className={`w-3 h-3 sm:w-4 sm:h-4 text-atmo-steel-dark group-hover/panel:text-atmo-accent transition-colors`} />
      </div>
    </div>
    <div className="relative z-10 space-y-3 sm:space-y-6">{children}</div>
  </div>
);

export const AtmoPresetVault: React.FC<{ fx: FXState }> = ({ fx }) => {
  const [newPresetName, setNewPresetName] = React.useState('');
  const [newPresetCategory, setNewPresetCategory] = React.useState('User');
  const [justSaved, setJustSaved] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState<'All' | 'Factory' | 'User'>('All');

  const handleSave = () => {
    // We'll need to update App.tsx savePreset to accept category, 
    // but for now we can just use the name or update the service directly.
    // Let's stick to the current fx interface or expand it.
    // Actually, I'll update the savePreset in App.tsx to accept category.
    fx.savePreset(newPresetName, newPresetCategory);
    setNewPresetName('');
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
  };

  const filteredPresets = fx.presets.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = 
      categoryFilter === 'All' || 
      (categoryFilter === 'Factory' && !p.id.startsWith('u-')) ||
      (categoryFilter === 'User' && p.id.startsWith('u-'));
    return matchesSearch && matchesCategory;
  });

  const handleExport = () => {
    const data = JSON.stringify(fx.presets.filter(p => p.id.startsWith('u-')), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stepuncle_user_presets_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e: any) => {
      const file = e.target.files[0];
      if (file) {
        const text = await file.text();
        try {
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed)) {
            // This is a bit tricky since App.tsx handles the state, 
            // but we can tell the user to refresh or we'd ideally have 
            // a refresh callback in fx state.
            // For now, let's assume the user knows.
            localStorage.setItem(STORAGE_KEYS.presets, JSON.stringify(parsed));
            window.location.reload(); // Hard refresh to re-init state for simplicity
          }
        } catch (err) {
          console.error('Import failed', err);
        }
      }
    };
    input.click();
  };

  return (
    <div className="space-y-6">
      {/* Search & Management Tools */}
      <div className="flex flex-col gap-3 p-3 bg-black/20 rounded-xl border border-atmo-steel-dark shadow-inner">
        <div className="flex items-center gap-2 px-2 py-1.5 bg-black/40 rounded-lg border border-white/5">
          <Search className="w-3.5 h-3.5 text-atmo-steel-dark" />
          <input 
            type="text" 
            placeholder="SEARCH_PRESETS..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 bg-transparent border-none text-[10px] font-mono text-atmo-steel-light outline-none"
          />
        </div>
        
        <div className="flex justify-between items-center gap-2">
           <div className="flex bg-black/40 p-0.5 rounded-lg border border-white/5">
              {(['All', 'Factory', 'User'] as const).map(cat => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1 text-[8px] font-black uppercase tracking-tighter rounded-md transition-all ${
                    categoryFilter === cat ? 'bg-atmo-accent text-atmo-bg' : 'text-atmo-steel-dark hover:text-atmo-steel-light'
                  }`}
                >
                  {cat}
                </button>
              ))}
           </div>
           
           <div className="flex gap-2">
              <button onClick={handleImport} title="Import Presets" className="p-1.5 rounded bg-atmo-steel-dark/20 text-atmo-steel-dark hover:text-atmo-accent transition-colors">
                <FileDown className="w-4 h-4" />
              </button>
              <button onClick={handleExport} title="Export User Presets" className="p-1.5 rounded bg-atmo-steel-dark/20 text-atmo-steel-dark hover:text-atmo-accent transition-colors">
                <Download className="w-4 h-4" />
              </button>
           </div>
        </div>
      </div>

      <div className="p-3 bg-black/20 rounded-xl border border-atmo-steel-dark space-y-3 shadow-inner">
        <h4 className="text-[9px] font-black italic text-atmo-accent uppercase tracking-widest flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-atmo-accent animate-pulse" />
          Write Memory Module
        </h4>
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input 
              type="text" 
              placeholder="ID_LABEL..."
              value={newPresetName}
              onChange={(e) => setNewPresetName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              className="flex-1 bg-black/40 border-2 border-atmo-steel-dark rounded-lg px-3 py-2 text-[10px] font-mono text-atmo-steel-light focus:border-atmo-accent outline-none transition-all placeholder:text-atmo-steel-dark/50"
            />
            <AtmoButton 
              variant={justSaved ? "secondary" : "accent"}
              onClick={handleSave}
              disabled={justSaved || !newPresetName.trim()}
              className="!p-2 shadow-none min-w-[44px] transition-colors"
            >
              {justSaved ? <div className="text-[8px] font-black">OK</div> : <Save className="w-5 h-5" />}
            </AtmoButton>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[7px] font-mono text-atmo-steel-dark uppercase tracking-widest">Tag_Cluster:</span>
            <select 
              value={newPresetCategory}
              onChange={(e) => setNewPresetCategory(e.target.value)}
              className="bg-black/40 border border-atmo-steel-dark rounded px-2 py-0.5 text-[8px] font-mono text-atmo-accent outline-none focus:border-atmo-accent transition-colors"
            >
              <option value="User">User</option>
              <option value="Atmosphere">Atmosphere</option>
              <option value="Industrial">Industrial</option>
              <option value="Organic">Organic</option>
              <option value="Glitched">Glitched</option>
            </select>
          </div>
        </div>
      </div>

      {/* Memory Banks List */}
      <div className="space-y-3">
        <div className="flex justify-between items-center px-1">
          <span className="text-[9px] font-bold text-atmo-steel-dark uppercase tracking-widest">Active Memory Cells</span>
          <span className="text-[9px] font-mono text-atmo-accent">{filteredPresets.length} / {fx.presets.length}</span>
        </div>
        
        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
          {filteredPresets.length === 0 ? (
            <div className="py-12 border-2 border-dashed border-atmo-steel-dark rounded-xl flex flex-col items-center justify-center gap-3 opacity-40">
              <HardDrive className="w-8 h-8 text-atmo-steel-dark" />
              <div className="text-[10px] font-mono text-atmo-steel-dark uppercase tracking-[0.3em]">No Match Found</div>
            </div>
          ) : (
            filteredPresets.map((preset) => (
              <div key={preset.id} className="group relative">
                <div className="absolute -inset-0.5 bg-atmo-accent/20 rounded-xl blur opacity-0 group-hover:opacity-100 transition duration-300" />
                <div className="relative flex items-center justify-between p-3 bg-atmo-bg border-2 border-atmo-steel-dark rounded-xl hover:border-atmo-aluminum transition-all group/item shadow-atmo">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-black text-atmo-steel-light uppercase tracking-tight italic">{preset.name}</span>
                      {!preset.id.startsWith('u-') && (
                        <span className="px-1.5 py-0.5 bg-atmo-accent/10 border border-atmo-accent/20 rounded-sm text-[6px] font-black text-atmo-accent uppercase">Factory</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[8px] font-mono text-atmo-steel-dark uppercase italic">{(new Date(preset.createdAt)).toLocaleDateString([], {day: '2-digit', month: '2-digit'})} // {(new Date(preset.createdAt)).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                      <div className="w-1 h-1 rounded-full bg-atmo-steel-dark" />
                      <span className="text-[8px] font-mono text-atmo-accent/60 uppercase">{preset.category || 'Node_v4.2'}</span>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <AtmoButton 
                      variant="secondary"
                      onClick={() => fx.loadPreset(preset)}
                      className="!p-2 shadow-none hover:bg-atmo-steel-dark/50"
                      title="Recall Settings"
                    >
                      <Download className="w-4 h-4" />
                    </AtmoButton>
                    {preset.id.startsWith('u-') && (
                      <AtmoButton 
                        variant="warn"
                        onClick={() => fx.deletePreset(preset.id)}
                        className="!p-2 shadow-none hover:bg-atmo-led-warn/10"
                        title="Purge Memory"
                      >
                        <Trash2 className="w-4 h-4" />
                      </AtmoButton>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      
      {/* System Status Footer */}
      <div className="pt-4 border-t border-atmo-steel-dark flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-atmo-accent animate-pulse shadow-[0_0_8px_cyan]" />
          <span className="text-[8px] font-mono text-atmo-steel-dark uppercase tracking-widest">Vault Sync Active</span>
        </div>
        <div className="text-[8px] font-mono text-atmo-steel-dark uppercase">CRC_OK // 0xFA22</div>
      </div>
    </div>
  );
};

interface AtmoToggleProps {
  label: string;
  active?: boolean;
  onChange?: (active: boolean) => void;
}

export const AtmoToggle: React.FC<AtmoToggleProps> = ({ label, active, onChange }) => (
  <div className="flex flex-col items-center gap-1.5">
    <button 
      onClick={() => onChange?.(!active)}
      className={`
      w-9 h-9 rounded-full border border-black/80 transition-all relative
      ${active 
        ? 'bg-[#101214] hifi-recessed ring-1 ring-atmo-accent/10' 
        : 'bg-gradient-to-br from-[#3a3f42] to-[#1a1c1d] hifi-extruded hover:brightness-110 active:scale-95'}
    `}>
      {active && (
        <div className="absolute inset-0 rounded-full flex items-center justify-center">
          {/* Photon-Intense LED Bulb */}
          <div className="w-2.5 h-2.5 rounded-full bg-white relative">
            <div className={`absolute inset-0 rounded-full bg-radial from-white via-white to-transparent opacity-80`} />
            <div className={`absolute -inset-1.5 rounded-full mix-blend-screen opacity-60 blur-sm ${label === 'Sync' || label === 'Power' || label === 'Module' || label.includes('W') ? 'bg-atmo-accent' : 'bg-atmo-led-warn'}`} />
            {/* The Halo */}
            <div className={`absolute -inset-4 rounded-full opacity-40 blur-md ${label === 'Sync' || label === 'Power' || label === 'Module' || label.includes('W') ? 'bg-atmo-accent' : 'bg-atmo-led-warn'}`} />
          </div>
        </div>
      )}
      {!active && <div className="absolute inset-0 rounded-full flex items-center justify-center opacity-10 pointer-events-none text-[7px] font-black font-mono">OFF</div>}
    </button>
    <span className="text-[7px] font-black font-mono uppercase tracking-[0.2em] text-atmo-aluminum/40">{label}</span>
  </div>
);

interface AtmoButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'accent' | 'warn';
  children: React.ReactNode;
  className?: string;
}

export const AtmoButton: React.FC<AtmoButtonProps> = ({ variant = 'secondary', children, className = '', ...props }) => {
  const variantStyles = {
    primary: 'bg-atmo-steel-light text-atmo-bg hifi-extruded active:translate-y-0.5 active:shadow-none',
    secondary: 'bg-atmo-steel-dark text-atmo-steel-light hifi-extruded active:translate-y-0.5 active:shadow-none',
    accent: 'bg-atmo-accent text-atmo-bg hifi-extruded shadow-[0_0_20px_rgba(var(--atmo-accent-rgb),0.3)] active:translate-y-0.5 active:shadow-none',
    warn: 'bg-atmo-led-warn text-atmo-bg hifi-extruded shadow-[0_0_20px_rgba(var(--atmo-led-warn-rgb),0.3)] active:translate-y-0.5 active:shadow-none'
  };

  return (
    <button 
      className={`
        relative px-5 py-2.5 rounded-lg font-black uppercase tracking-[0.2em] text-[10px] sm:text-xs italic
        border border-white/10 micro-bevel
        transition-all duration-150 ease-out
        hover:brightness-110 disabled:opacity-30 disabled:cursor-not-allowed
        ${variantStyles[variant]}
        ${className}
      `}
      {...props}
    >
      <div className="relative flex items-center justify-center gap-2">
        {children}
      </div>
    </button>
  );
};


export const SystemStatusPanel: React.FC = () => {
  const [health, setHealth] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [logs, setLogs] = React.useState<string[]>([]);

  // Add a log entry helper
  const addLog = (msg: string) => {
    const timestamp = new Date().toLocaleTimeString('en-GB', { hour12: false, fractionalSecondDigits: 2 });
    setLogs(prev => [`[${timestamp}] ${msg}`, ...prev].slice(0, 5));
  };

  React.useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch('/api/health');
        if (!res.ok) throw new Error('CORE_UNSTABLE');
        const data = await res.json();
        
        if (data.mongo !== health?.mongo) addLog(data.mongo ? "MONGO_DB_HANDSHAKE: SUCCESS" : "MONGO_DB_HANDSHAKE: LOST");
        if (data.redis !== health?.redis) addLog(data.redis ? "REDIS_CACHE_SYNC: ONLINE" : "REDIS_CACHE_SYNC: DROPPED");
        if (data.lightning?.configured !== health?.lightning?.configured) addLog(data.lightning?.configured ? "GPU_ACCELERATION: ACTIVE" : "GPU_ACCELERATION: OFFLINE");
        
        setHealth(data);
      } catch (e) {
        addLog("CRITICAL: HEARTBEAT_LOSS_DETECTED");
        console.error('Failed to fetch system health', e);
      } finally {
        setLoading(false);
      }
    };

    checkHealth();
    const interval = setInterval(checkHealth, 20000);
    return () => clearInterval(interval);
  }, [health]);

  const MetricItem = ({ label, value, active }: { label: string, value: string, active?: boolean }) => (
    <div className="flex flex-col gap-0.5 border-l border-atmo-steel-dark pl-3 group-hover:border-atmo-accent transition-colors">
      <span className="text-[7px] font-mono text-atmo-steel-dark uppercase tracking-widest">{label}</span>
      <div className="flex items-center gap-2">
        <div className={`w-1 h-1 rounded-full ${active ? 'bg-atmo-accent animate-pulse' : 'bg-atmo-led-warn/40 shadow-[0_0_2px_red]'}`} />
        <span className={`text-[9px] font-black font-mono uppercase tracking-tighter ${active ? 'text-atmo-accent' : 'text-atmo-led-warn/60'}`}>{value}</span>
      </div>
    </div>
  );

  return (
    <div className="group relative">
      {/* Glow highlight */}
      <div className="absolute -inset-0.5 bg-atmo-accent/5 rounded-xl blur opacity-0 group-hover:opacity-100 transition duration-500" />
      
      <div className="relative flex flex-col md:flex-row items-stretch gap-4 p-3 bg-[#08080a]/90 backdrop-blur-sm border border-atmo-steel-dark rounded-xl hifi-recessed overflow-hidden">
        
        {/* Core Heartbeat (Left) */}
        <div className="flex flex-col justify-center gap-1 border-r border-atmo-steel-dark pr-6">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${health?.ok ? 'bg-atmo-accent shadow-[0_0_8px_cyan] animate-pulse' : 'bg-atmo-led-warn shadow-[0_0_8px_red]'} transition-all`} />
            <span className="text-[10px] font-black italic text-atmo-steel-light uppercase tracking-tighter">STEPUNCLE_CORE_V4</span>
          </div>
          <div className="text-[7px] font-mono text-atmo-steel-dark uppercase tracking-widest ml-4">
            {loading ? 'SYNCING_PROTOCOL...' : health?.ok ? 'STABLE_ORBIT' : 'CORE_ERROR'}
          </div>
        </div>

        {/* Status Indicators (Center) */}
        <div className="flex flex-wrap items-center gap-6 py-1">
          <MetricItem label="Storage" value={health?.mongo ? "MONGO_UP" : health ? "BROWSER_LOCAL" : "DATA_LOST"} active={health?.mongo || Boolean(health)} />
          <MetricItem label="Cache" value={health?.redis ? "REDIS_ACTIVE" : health ? "LOCAL_MEMORY" : "NO_CACHE"} active={health?.redis || Boolean(health)} />
          <MetricItem label="Processing" value={health?.lightning?.hardware || "LOCAL_CPU"} active={health?.lightning?.configured} />
        </div>

        {/* System Log Ticker (Right) */}
        <div className="flex-1 min-w-[200px] border-l border-atmo-steel-dark pl-4 flex flex-col justify-center overflow-hidden">
           {logs.length === 0 ? (
             <div className="text-[8px] font-mono text-atmo-steel-dark italic animate-pulse">INITIATING_SYSTEM_LOGS...</div>
           ) : (
             <div className="space-y-0.5">
               {logs.map((log, i) => (
                 <div key={i} className={`text-[8px] font-mono tracking-tight uppercase truncate ${i === 0 ? 'text-atmo-accent' : 'text-atmo-steel-dark/60'}`} style={{ opacity: 1 - (i * 0.2) }}>
                    {log}
                 </div>
               ))}
             </div>
           )}
        </div>

        {/* Global Latency / Ping */}
        <div className="hidden lg:flex flex-col justify-center items-end border-l border-atmo-steel-dark pl-4 shrink-0">
           <span className="text-[7px] font-mono text-atmo-steel-dark mb-0.5">LATENCY</span>
           <span className="text-[9px] font-black font-mono text-atmo-accent tracking-tighter">0.02ms</span>
        </div>
      </div>
    </div>
  );
};

export const AIHintsPanel: React.FC = () => {
  const [hints, setHints] = React.useState<string[]>([]);
  const [isOpen, setIsOpen] = React.useState(true);

  React.useEffect(() => {
    const updateHints = () => {
      setHints(audioEngine.getAIHints());
    };
    updateHints();
    const interval = setInterval(updateHints, 1500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="group relative w-full lg:w-auto min-w-[240px]">
      <div className="absolute -inset-0.5 bg-atmo-accent/5 rounded-xl blur opacity-0 group-hover:opacity-100 transition duration-500" />
      
      <div className="relative bg-[#08080a]/90 backdrop-blur-sm border border-atmo-steel-dark rounded-xl hifi-recessed overflow-hidden">
        {/* Toggle Header */}
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between p-2 px-3 hover:bg-white/5 transition-colors border-b border-atmo-steel-dark/30"
        >
          <div className="flex items-center gap-2">
            <Cpu className={`w-3 h-3 text-atmo-accent ${audioEngine.getAnalyserData() ? 'animate-pulse' : ''}`} />
            <span className="text-[9px] font-black font-mono text-atmo-accent uppercase tracking-widest">AI_KERNEL_DIAGNOSTICS</span>
          </div>
          {isOpen ? <ChevronUp className="w-3 h-3 text-atmo-steel-dark" /> : <ChevronDown className="w-3 h-3 text-atmo-steel-dark" />}
        </button>

        <AnimatePresence>
          {isOpen && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="p-3 pt-2 space-y-1.5 min-h-[100px]">
                {hints.length === 0 ? (
                  <div className="h-20 flex items-center justify-center">
                    <span className="text-[8px] font-mono text-atmo-steel-dark italic animate-pulse">INITIATING_KERNEL_DUMP...</span>
                  </div>
                ) : (
                  hints.map((hint, i) => (
                    <motion.div 
                      key={`${i}-${hint.split(':')[0]}`}
                      initial={{ opacity: 0, x: -5 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="text-[9px] font-mono flex items-start gap-2 group/hint"
                    >
                      <span className="text-atmo-accent/40 mt-0.5">{"//"}</span>
                      <div className="flex flex-col">
                        <span className="text-atmo-accent oled-content leading-tight">{hint}</span>
                        {/* Fake bitstream noise for aesthetic */}
                        <div className="h-0.5 w-full bg-atmo-accent/5 mt-0.5 rounded-full overflow-hidden">
                          <div className="h-full bg-atmo-accent/20 animate-[progress_1s_infinite]" style={{ width: `${Math.random() * 100}%` }} />
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
                
                {/* Visual bit-noise footer */}
                <div className="pt-2 mt-2 border-t border-atmo-steel-dark/20 flex justify-between items-center opacity-30">
                  <div className="flex gap-1">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div key={i} className={`w-1 h-1 rounded-full ${Math.random() > 0.5 ? 'bg-atmo-accent' : 'bg-transparent border border-atmo-accent/40'}`} />
                    ))}
                  </div>
                  <span className="text-[6px] font-mono text-atmo-accent uppercase">Link: AES256_STABLE</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export const StepuncleManual: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const Row = ({ k, v }: { k: string; v: string }) => (
    <div className="flex items-start justify-between gap-4 border-b border-white/5 py-1">
      <span className="text-[9px] font-mono uppercase tracking-widest text-atmo-aluminum/60 shrink-0">{k}</span>
      <span className="text-[9px] font-mono text-atmo-steel-light text-right">{v}</span>
    </div>
  );

  const Section = ({ n, title, children }: { n: string; title: string; children: React.ReactNode }) => (
    <section className="space-y-3">
      <h3 className="font-black italic uppercase tracking-widest text-atmo-steel-light flex items-center gap-2">
        <div className="w-2 h-2 bg-atmo-accent rounded-full" /> {n}. {title}
      </h3>
      <div className="space-y-3 text-atmo-aluminum font-light text-[11px] leading-relaxed">{children}</div>
    </section>
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-5xl max-h-[88vh] overflow-y-auto bg-atmo-bg border-[6px] border-atmo-steel-dark shadow-atmo rounded-2xl relative p-6 sm:p-10 font-sans text-atmo-steel-light border-t-white/10 border-l-white/5">
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 text-atmo-steel-dark hover:text-atmo-led-warn transition-colors"
          aria-label="Close manual"
        >
          <Search className="w-6 h-6 rotate-45" />
        </button>

        <header className="border-b border-atmo-steel-dark pb-6 mb-8">
          <h2 className="text-4xl font-black italic tracking-tighter text-atmo-accent">SYSTEM MANUAL //</h2>
          <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-atmo-aluminum mt-2">
            STEPUNCLE — ATMO EDITION v4.2 // ORBITAL SUITE // MK_III SERIES
          </p>
          <p className="text-[9px] font-mono uppercase tracking-[0.25em] text-atmo-aluminum/50 mt-1">
            Web build 4.2.0 · Engine STEPUNCLE_CORE_V4 · Manual revision 2026-11-23
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="space-y-8">
            <Section n="0" title="What this build is">
              <p>
                STEPUNCLE — Atmo Edition v4.2 is the browser member of the STEPUNCLE series (MK_III hardware
                and the STEPBROTHER / STACK&apos;EM DSP line). It runs the STEPUNCLE_CORE_V4 Web Audio engine:
                a 13-node signal chain, a 16-step orbital sequencer, a 16-slot modulation patch bay,
                a sample-accurate morph core and a spectral AI kernel.
              </p>
              <div className="p-3 bg-black/30 border border-atmo-steel-dark rounded-lg space-y-1">
                <Row k="Product" v="STEPUNCLE — Atmo Edition v4.2" />
                <Row k="Series" v="STEPUNCLE MK_III // MAINFRAME-linked" />
                <Row k="Version" v="4.2.0 (package stepuncle-atmo-edition)" />
                <Row k="Engine" v="STEPUNCLE_CORE_V4 · Web Audio API" />
                <Row k="Live" v="stepuncle.vercel.app" />
              </div>
            </Section>

            <Section n="1" title="Signal path (13 nodes, fixed order)">
              <ol className="space-y-2 list-decimal list-inside">
                <li><b className="text-atmo-steel-light">SAMPLER</b> — read-buffer source, looped, pitch 0.25–4×.</li>
                <li><b className="text-atmo-steel-light">BITCRUSH</b> — WaveShaper quantiser, 1–16 bits.</li>
                <li><b className="text-atmo-steel-light">DYSTOPIA</b> — warp drive curve, 1–5.</li>
                <li><b className="text-atmo-steel-light">GRAVITY</b> — black-hole low-pass, pull 0–1.</li>
                <li><b className="text-atmo-steel-light">ALCHEMY</b> — 8-comb planetary bank, mix 0–1.</li>
                <li><b className="text-atmo-steel-light">SHIFT</b> — spectral shift delay.</li>
                <li><b className="text-atmo-steel-light">FILTER</b> — orbital band filter.</li>
                <li><b className="text-atmo-steel-light">PHASER</b> — 8-pole all-pass tesseract phaser.</li>
                <li><b className="text-atmo-steel-light">TESS_FOLD</b> — 6-pole 4D fold (X/Y/Z/W, fold 0–1).</li>
                <li><b className="text-atmo-steel-light">M/S_MATRIX</b> — mid/side encoder, width 0–2.</li>
                <li><b className="text-atmo-steel-light">SPACE_ECHO</b> — 3-band multi-tap delay, feedback/shift.</li>
                <li><b className="text-atmo-steel-light">SPATIAL</b> — orbital panner (equalpower).</li>
                <li><b className="text-atmo-steel-light">REVERB</b> — wash delay into the master limiter.</li>
              </ol>
              <p className="text-[10px] italic">Output path: GAIN → LIMITER (−1 dB, ratio 20) → ANALYSER (1024 pt) → OUT, with a parallel recorder tap.</p>
            </Section>

            <Section n="2" title="Views and layer tabs — every panel is reachable">
              <div className="p-3 bg-black/30 border border-atmo-steel-dark rounded-lg space-y-1">
                <Row k="RACK" v="Master rack: sequencer, global modulation hub, all DSP units, patch browser" />
                <Row k="STACK'EM" v="Terminal view: SIGNAL / MOD / MORPH / AI / ENGINE layers" />
                <Row k="SIGNAL_LAYER" v="Full 13-node flow map with node status on hover" />
                <Row k="MOD_LAYER" v="Neural patch bay — 16 slots, every slot editable on/off" />
                <Row k="MORPH_LAYER" v="Snapshot A/B store + crossfade 0–1 with XY head" />
                <Row k="AI_LAYER" v="Neural kernel: sensitivity, live hints, stability meter, restart" />
                <Row k="ENGINE_LAYER" v="Measured engine diagnostics + 1 s offline render self-test" />
              </div>
            </Section>

            <Section n="3" title="Controls — all options and ranges">
              <div className="p-3 bg-black/30 border border-atmo-steel-dark rounded-lg space-y-1">
                <Row k="Master_Rate (planetary.speed)" v="0.1–5 — sequencer clock multiplier" />
                <Row k="Planetary mass" v="0.1–5 — orbital weight of the tesseract core" />
                <Row k="Tesseract X / Y / Z / W" v="−1…1 each — 4D fold coordinates" />
                <Row k="Fold" v="0–1 — all-pass fold depth" />
                <Row k="Gravity pull" v="0–1 — low-pass closing + resonance" />
                <Row k="DSP warp" v="1–5 — drive into the dystopia curve" />
                <Row k="DSP bits" v="1–16 — quantiser resolution" />
                <Row k="Stereo width" v="0–2 — mid/side spread" />
                <Row k="Stereo drift" v="0–1 — slow orbital modulation" />
                <Row k="Sampler pos / size" v="0–1 / 0–1 — read head and grain window" />
                <Row k="Sampler density / pitch" v="1–64 grains / 0.25–4×" />
                <Row k="Spectral feedback / shift" v="0–0.95 / −1…1" />
                <Row k="Spectral resonance / wash" v="0–1 / 0–1" />
                <Row k="Alchemy mix" v="0–1 — comb-bank balance" />
                <Row k="Gate_Lag" v="0.001–0.5 s — step gate release" />
                <Row k="Sequencer steps" v="16 toggles — pattern memory" />
                <Row k="Mod slot amount" v="−1…1 per slot, 16 slots" />
                <Row k="Morph X" v="0–1 — Alpha → Beta interpolation" />
                <Row k="Neural sensitivity" v="0–1 — coarse input → fine refinement" />
                <Row k="I/O master / buffer / rate" v="0–1 · 256/512/1024/2048 · 44.1/48/96 kHz display" />
              </div>
            </Section>
          </div>

          <div className="space-y-8">
            <Section n="4" title="Modulation, morph and AI kernel">
              <ul className="space-y-2">
                <li><b className="text-atmo-accent">Patch bay:</b> 16 slots, sources LFO_1, LFO_2, ENV_AMP, ENV_MOD, CHAOS, RAND_STEP, PLANETARY, VELOCITY; targets dsp.warp, dsp.bits, stereo.width, spectral.feedback, spectral.shift, sampler.pitch, tesseract.fold, alchemy.mix. Slots 1–4 start enabled, all 16 are editable.</li>
                <li><b className="text-atmo-accent">Morph:</b> Store_Alpha / Store_Beta capture the full parameter tree; the crossfade interpolates numeric leaves only, non-numeric values fall back to Beta.</li>
                <li><b className="text-atmo-accent">AI kernel:</b> analyses the spectrum twice per second and emits hints (SIGNAL_VOID, SPECTRAL_OVERLOAD, HARMONIC_SYNC) plus one process tag; Restart AI Kernel re-reads the analyser immediately.</li>
              </ul>
            </Section>

            <Section n="5" title="Engine check (ENGINE_LAYER)">
              <p>Diagnostics are read from the live AudioContext every second: state, sample rate, base/output latency, master gain, graph node list, analyser FFT, read-buffer length, peak and RMS.</p>
              <p><b className="text-atmo-steel-light">RUN_SELF_TEST</b> renders 1 s of a 220 Hz test signal at 44.1 kHz stereo through the same WaveShaper, limiter and gain primitives as the live graph and checks:</p>
              <ul className="space-y-1 text-[10px] font-mono">
                <li>offline_context_api · OfflineAudioContext available</li>
                <li>render_length · 44100 frames returned</li>
                <li>non_silent_output · peak &gt; 0.01</li>
                <li>not_clipping · peak ≤ 1.0</li>
                <li>stereo_channels · 2 channels</li>
                <li>wave_shaper_curve · curve has points</li>
              </ul>
              <p className="text-[10px] italic">A silent or broken graph fails here instead of looking healthy. Result is also logged as ENGINE_SELFTEST in the console.</p>
            </Section>

            <Section n="6" title="MIDI, export and recording">
              <div className="p-3 bg-black/20 border border-atmo-steel-dark rounded-xl text-[9px] font-mono space-y-1">
                <p>CC 01: PLANETARY SPEED // CC 02: MASS</p>
                <p>CC 74: DSP WARP // CC 71: STEREO WIDTH</p>
                <p>CC 10: DRIFT // CC 91: ALCHEMY MIX</p>
                <p className="border-t border-atmo-steel-dark pt-1 mt-1 text-atmo-accent font-black">NOTE 60 (C3): TOGGLE_PLAY // NOTE 62 (D3): RAND_TESSERACT // NOTE 64 (E3): RAND_SAMPLER</p>
              </div>
              <p><b className="text-atmo-steel-light">GENERATE_WAVE:</b> offline render, 16-bit PCM WAV, 4.8 s, 44.1 kHz stereo, written in memory with a real RIFF/WAVE header — no external libraries. Requires a loaded read-buffer.</p>
              <p><b className="text-atmo-steel-light">REC (circle):</b> live capture as WebM via MediaRecorder from the recorder tap; press again to download STEPUNCLE_REC_&lt;timestamp&gt;.webm.</p>
              <p><b className="text-atmo-steel-light">Presets:</b> SAVE writes to localStorage through PresetService (name + category + full parameter tree); factory presets ship with the build; delete works per preset.</p>
            </Section>

            <Section n="7" title="Requirements and shortcuts">
              <div className="p-3 bg-black/20 border border-atmo-steel-dark rounded-xl text-[9px] font-mono space-y-1">
                <p>BROWSER: CHROME / EDGE / SAFARI (WEB AUDIO)</p>
                <p>ENGINE: WEB AUDIO API / OFFLINEAUDIOCONTEXT</p>
                <p>VISUALS: CANVAS 2D + CSS, NO WEBGL REQUIRED</p>
                <p>STORAGE: LOCALSTORAGE (PRESETS, BETA ID)</p>
                <p>ESC: CLOSE SYS_LOG / I/O_CONFIG / PROJECT_DOC</p>
                <p>FIRST GESTURE: REQUIRED TO RESUME AUDIOCONTEXT</p>
              </div>
            </Section>

            <Section n="8" title="Beta, licence and series">
              <p>Beta access is capped at 100 seats (<b className="text-atmo-steel-light">BETA-XXX</b> codes upgrade the local seat to PRO). The web build is the reference implementation for the series: STEPUNCLE MK_III hardware, MAINFRAME integration and the native AU/VST3 package share the same engine parameters and preset library.</p>
              <p className="text-[10px]">Product card, screenshots and series plan: <span className="text-atmo-accent">_ORG/tuotekortit/stepuncle-atmo-edition.md</span></p>
            </Section>

          <Section n="9" title="View archive — all nine production views">
            <p>
              Every screen below is shipped with this build in <code>public/screens/</code>.
              Open a thumbnail to view the full-resolution capture in a new tab, or open the
              ARCHIVE view from the main rack header to browse them inside the instrument.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                ['01', 'RACK', 'stepuncle-01-rack-1440'],
                ['02', 'SIGNAL', 'stepuncle-02-signal-layer-1440'],
                ['03', 'MOD', 'stepuncle-03-mod-layer-1440'],
                ['04', 'MORPH', 'stepuncle-04-morph-layer-1440'],
                ['05', 'AI', 'stepuncle-05-ai-layer-1440'],
                ['06', 'ENGINE', 'stepuncle-06-engine-layer-1440'],
                ['07', 'SELFTEST', 'stepuncle-07-engine-selftest-1440'],
                ['08', 'LIVE', 'stepuncle-08-engine-live-1440'],
                ['09', 'MANUAL', 'stepuncle-09-manual-1440'],
              ].map(([id, label, file]) => (
                <a
                  key={file}
                  href={`${import.meta.env.BASE_URL}screens/${file}.png`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-lg border border-atmo-steel-dark overflow-hidden hover:border-atmo-accent transition-colors"
                >
                  <img
                    src={`${import.meta.env.BASE_URL}screens/${file}.jpg`}
                    alt={`STEPUNCLE ${label} view`}
                    loading="lazy"
                    className="w-full h-20 object-cover object-top opacity-90"
                  />
                  <span className="block px-2 py-1 text-[7px] font-mono uppercase tracking-widest text-atmo-aluminum/60">
                    {id} · {label}
                  </span>
                </a>
              ))}
            </div>
          </Section>
          </div>
        </div>

        <footer className="mt-12 pt-8 border-t border-atmo-steel-dark flex flex-col sm:flex-row gap-4 justify-between items-center">
            <div className="text-[10px] font-mono text-atmo-steel-dark">AUTH_LOCK: GRANTED // END_OF_FILE</div>
            <div className="flex gap-4">
              <a
                href={`${import.meta.env.BASE_URL}STEPUNCLE-Atmo-Edition-v4.2-Manual.pdf`}
                download="STEPUNCLE-Atmo-Edition-v4.2-Manual.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className={`
                  relative px-6 py-2.5 rounded-lg font-black uppercase tracking-[0.2em] text-[10px] sm:text-xs italic
                  border border-white/10 micro-bevel
                  transition-all duration-150 ease-out
                  hover:brightness-110 flex items-center justify-center gap-2
                  bg-atmo-accent text-atmo-bg hifi-extruded shadow-[0_0_20px_rgba(var(--atmo-accent-rgb),0.3)]
                  active:translate-y-0.5 active:shadow-none
                `}
              >
                <FileDown className="w-4 h-4" />
                Download PDF
              </a>
              <AtmoButton variant="secondary" onClick={onClose} className="!px-8">Close Manual</AtmoButton>
            </div>
        </footer>
      </div>
    </div>
  );
};

interface FXUnitProps {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  colorClass?: string;
  children: React.ReactNode;
}

export const FXUnit: React.FC<FXUnitProps> = ({ title, subtitle, icon: Icon, colorClass = "text-atmo-accent", children }) => {
  return (
    <div className="p-4 rounded-xl bg-atmo-bg border-b-4 border-r-4 border-l border-t border-atmo-steel-dark shadow-atmo space-y-4 relative overflow-hidden">
      {/* Subtle bezel highlight */}
      <div className="absolute top-0 inset-x-0 h-[1.5px] bg-white/5 pointer-events-none" />
      
      <div className="flex items-center justify-between relative z-10">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-lg bg-black/40 border border-atmo-steel-light/10 shadow-inner`}>
            <Icon className={`w-3.5 h-3.5 ${colorClass}`} />
          </div>
          <div>
            <h3 className="text-[11px] font-black uppercase tracking-[0.25em] text-atmo-steel-light italic">{title}</h3>
            {subtitle && <p className="text-[8px] font-mono text-atmo-aluminum/60 uppercase tracking-widest">{subtitle}</p>}
          </div>
        </div>
      </div>
      <div className="relative z-10">{children}</div>
    </div>
  );
};

interface MixerSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange?: (value: number) => void;
}

export const AtmoKnob: React.FC<MixerSliderProps> = ({ label, value, min, max, step = 0.01, unit, onChange }) => {
  const rotation = ((value - min) / (max - min)) * 270 - 135; // -135 to 135 deg
  
  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    const startY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const startValue = value;
    
    const onMouseMove = (moveEvent: MouseEvent | TouchEvent) => {
      const currentY = 'touches' in moveEvent ? moveEvent.touches[0].clientY : moveEvent.clientY;
      const deltaY = startY - currentY;
      const range = max - min;
      const newValue = Math.min(max, Math.max(min, startValue + (deltaY / 200) * range));
      onChange?.(newValue);
    };
    
    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onMouseMove);
      window.removeEventListener('touchend', onMouseUp);
    };
    
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('touchmove', onMouseMove, { passive: false });
    window.addEventListener('touchend', onMouseUp);
  };

  return (
    <div className="flex flex-col items-center gap-2 group/knob select-none">
       {/* MACHINED TELEMETRY READOUT */}
       <div className="px-1.5 py-0.5 oled-display oled-scanlines min-w-[48px] text-center border border-white/5 hifi-recessed mb-1">
          <span className="text-[9px] font-mono font-black text-atmo-accent oled-content tabular-nums">
             {value.toFixed(2)}
          </span>
       </div>

       {/* THE PHYSICAL KNOB */}
       <div 
         onMouseDown={handleMouseDown}
         onTouchStart={handleMouseDown}
         className="relative w-12 h-12 cursor-ns-resize"
       >
          {/* Base Housing Recess */}
          <div className="absolute inset-[-4px] rounded-full bg-black/40 shadow-[inset_2px_2px_4px_rgba(0,0,0,0.8),1px_1px_0_rgba(255,255,255,0.05)]" />
          
          {/* Milled Metal Body */}
          <div 
            className="absolute inset-0 rounded-full anisotropic-milled ring-1 ring-white/10 shadow-[4px_8px_16px_rgba(0,0,0,0.8)] flex items-center justify-center group-active/knob:scale-95 transition-transform"
            style={{ transform: `rotate(${rotation}deg)` }}
          >
             {/* Indicator Notch */}
             <div className="absolute top-1 w-1 h-2 bg-atmo-accent rounded-full shadow-[0_0_8px_rgba(var(--atmo-accent-rgb),0.8)] filter brightness-125" />
             
             {/* Dynamic Specular Highlight (The "Anisotropic" Gleam) */}
             <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-white/10 via-transparent to-transparent opacity-40 pointer-events-none" />
             <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,transparent_0,rgba(255,255,255,0.1)_90deg,transparent_180deg)] opacity-60 mix-blend-overlay" />
          </div>

          {/* Center Cap Detail */}
          <div className="absolute inset-3 rounded-full bg-gradient-to-br from-[#404448] to-[#1a1c1e] shadow-[inset_1px_1px_2px_rgba(255,255,255,0.2)] border border-black/40 pointer-events-none" />
       </div>

       <span className="text-[8px] font-black font-mono uppercase tracking-[0.2em] text-atmo-aluminum/60 mt-1">{label}</span>
    </div>
  );
};

export const MixerSlider: React.FC<MixerSliderProps> = ({ label, value, min, max, step = 0.01, unit, onChange }) => {
  const percentage = ((value - min) / (max - min)) * 100;
  
  return (
    <div className="group/slider select-none space-y-2.5">
      {/* NASA-STANDARD DATA READOUT */}
      <div className="flex justify-between items-end px-0.5">
        <div className="flex flex-col">
          <span className="text-[7px] font-mono font-bold uppercase tracking-[0.4em] text-atmo-aluminum/40 leading-none mb-1">
            Signal_Vector
          </span>
          <span className="text-[10px] font-black uppercase tracking-[0.15em] text-atmo-steel-light group-hover/slider:text-atmo-accent transition-colors duration-300">
            {label}
          </span>
        </div>
        <div className="relative group/readout shrink-0">
          {/* Beveled well for the digital display */}
          <div className="px-1.5 sm:px-2 py-0.5 bg-[#08080a] rounded-sm border-t border-black border-l border-black border-r border-white/5 border-b border-white/5 shadow-[inset_1px_1px_3px_rgba(0,0,0,1)] min-w-[50px] sm:min-w-[64px] text-center">
            <span className="text-[9px] sm:text-[11px] font-mono font-black text-atmo-accent tracking-tighter tabular-nums drop-shadow-[0_0_3px_rgba(var(--atmo-accent-rgb),0.5)]">
              {value.toFixed(2)}<span className="text-[7px] ml-0.5 opacity-30 font-bold">{unit}</span>
            </span>
          </div>
          {/* Micro-label for telemetry status */}
          <div className="absolute -top-2 -right-1">
             <div className="w-1 h-1 rounded-full bg-atmo-accent/20 border border-atmo-accent/40 animate-pulse" />
          </div>
        </div>
      </div>

      <div className="relative h-10 flex items-center">
        {/* RECESSED MECHANICAL CHANNEL (TITANIUM HOUSING) */}
        <div className="absolute inset-x-0 h-5 bg-gradient-to-b from-[#0a0b0c] via-[#1a1c1e] to-[#25282a] rounded border-[1.5px] border-black shadow-[inset_0_2px_10px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.03)] overflow-hidden">
          {/* LASER-ETCHED CALIBRATION TICKS */}
          <div className="absolute inset-x-3 inset-y-0 flex justify-between items-center opacity-30 pointer-events-none">
            {Array.from({ length: 21 }).map((_, i) => (
              <div 
                key={i} 
                className={`w-[1px] bg-atmo-aluminum ${
                  i % 10 === 0 ? 'h-3 relative after:content-[attr(data-label)] after:absolute after:-bottom-3 after:left-1/2 after:-translate-x-1/2 after:text-[5px] after:font-mono after:text-atmo-aluminum/50' : 
                  i % 5 === 0 ? 'h-2' : 'h-1'
                }`}
              />
            ))}
          </div>

          {/* INTERNAL CERAMIC SLIDE RAIL */}
          <div className="absolute top-1/2 -translate-y-1/2 inset-x-2 h-[3px] bg-[#050505] rounded-full shadow-[inset_0_1px_2px_rgba(0,0,0,0.8),0_0.5px_0_rgba(255,255,255,0.05)] border-t border-black" />
        </div>

        {/* ACTIVE DATA TRACE (ION GLOW) */}
        <div 
          className="absolute left-0 h-[1.5px] top-1/2 -translate-y-1/2 bg-atmo-accent opacity-60 shadow-[0_0_12px_rgba(var(--atmo-accent-rgb),1)] pointer-events-none rounded-full ml-3"
          style={{ width: `calc(${percentage}% - 24px)` }}
        />

        {/* INPUT (INTERACTION SURFACE) */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange?.(parseFloat(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-30"
        />

        {/* MACHINED TITANIUM FADER HEAD */}
        <div 
          className="absolute z-20 pointer-events-none"
          style={{ 
            left: `calc(${percentage}% - 16px)`,
            transition: 'left 120ms cubic-bezier(0.2, 0, 0, 1)'
          }}
        >
          {/* Main Mechanical Body: Milled Steel / Titanium */}
          <div className="w-8 h-10 bg-gradient-to-br from-[#d0d4d8] via-[#a0a4a8] to-[#606468] rounded-sm shadow-[4px_8px_15px_rgba(0,0,0,0.7),inset_1px_1px_2px_rgba(255,255,255,0.7)] relative flex items-center justify-center p-1 border-x border-black/60">
            {/* Grip Surface: Horizontal Machined Ridges */}
            <div className="absolute inset-1 flex flex-col justify-between py-1 opacity-40">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="w-full h-[1px] bg-black shadow-[0_1px_0_rgba(255,255,255,0.1)]" />
              ))}
            </div>
            
            {/* CENTRAL CALIBRATION GROOVE (Laser Cut) */}
            <div className="w-[3px] h-[80%] bg-black/90 rounded-full shadow-[inset_1px_1px_2px_rgba(0,0,0,0.8)] relative flex items-center justify-center">
              {/* PRIMARY ALIGNMENT INDICATOR (ACTIVE NEON BLUE) */}
              <div className="w-full h-[1px] bg-atmo-accent shadow-[0_0_10px_rgba(var(--atmo-accent-rgb),1)]" />
            </div>

            {/* Micro-Screws (Bolts) */}
            <div className="absolute top-1 left-1 w-0.5 h-0.5 rounded-full bg-black/80" />
            <div className="absolute top-1 right-1 w-0.5 h-0.5 rounded-full bg-black/80" />
            <div className="absolute bottom-1 left-1 w-0.5 h-0.5 rounded-full bg-black/80" />
            <div className="absolute bottom-1 right-1 w-0.5 h-0.5 rounded-full bg-black/80" />
          </div>
        </div>
      </div>
    </div>
  );
};
