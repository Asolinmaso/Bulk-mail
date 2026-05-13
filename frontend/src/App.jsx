import React, { useState, useEffect } from 'react';
import { Mail, Plus, Send, AlertCircle, Clock, BarChart3, Settings, LogOut, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { io } from 'socket.io-client';
import toast, { Toaster } from 'react-hot-toast';

const socket = io('http://localhost:5000');

export default function App() {
  const [campaigns, setCampaigns] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    sent: 0,
    failed: 0,
    engagement: 0
  });

  const [formData, setFormData] = useState({
    name: '',
    subject: '',
    body: '',
    provider: 'smtp',
    delay: 2
  });

  const [recipientsFile, setRecipientsFile] = useState(null);
  const [attachments, setAttachments] = useState([]);

  useEffect(() => {
    fetchStats();
    socket.on('campaign_progress', (data) => {
      setCampaigns(prev => prev.map(c => 
        c._id === data.campaign_id ? { ...c, progress: data.progress, sent_count: data.sent, failed_count: data.failed } : c
      ));
    });
    return () => socket.off('campaign_progress');
  }, []);

  const fetchStats = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/campaigns/stats');
      setCampaigns(res.data);
      
      const totalSent = res.data.reduce((acc, curr) => acc + (curr.sent_count || 0), 0);
      const totalFailed = res.data.reduce((acc, curr) => acc + (curr.failed_count || 0), 0);
      const totalOpened = res.data.reduce((acc, curr) => acc + (curr.opened_by?.length || 0), 0);
      
      setStats({
        total: totalSent + totalFailed,
        sent: totalSent,
        failed: totalFailed,
        engagement: totalSent > 0 ? Math.round((totalOpened / totalSent) * 100) : 0
      });
    } catch (err) {
      toast.error("Failed to connect to backend");
    }
  };

  const handleLaunch = async (e) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append('name', formData.name);
    data.append('subject', formData.subject);
    data.append('body', formData.body);
    data.append('provider', formData.provider);
    data.append('delay', formData.delay);
    data.append('recipients', recipientsFile);
    attachments.forEach(file => data.append('attachments', file));

    try {
      await axios.post('http://localhost:5000/api/campaigns/create', data);
      toast.success("Campaign launched successfully!");
      setShowModal(false);
      fetchStats();
    } catch (err) {
      toast.error("Error launching campaign");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <Toaster position="top-right" />
      
      {/* Header */}
      <header className="flex justify-between items-center mb-12">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 glass flex items-center justify-center rounded-xl">
            <Mail className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">BulkMail <span className="gradient-text">Pro</span></h1>
            <p className="text-text-muted text-sm">Enterprise Campaign Dashboard</p>
          </div>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary">
          <Plus size={20} /> Create Campaign
        </button>
      </header>

      {/* Stats Grid */}
      <div className="dashboard-grid mb-12">
        <StatCard icon={<Send className="text-primary" />} label="Total Dispatched" value={stats.sent} sub="+12% from last week" />
        <StatCard icon={<AlertCircle className="text-error" />} label="Delivery Failures" value={stats.failed} sub="Action Required" />
        <StatCard icon={<Clock className="text-yellow-500" />} label="In Queue" value={campaigns.filter(c => c.status === 'processing').length} sub="Processing..." />
        <StatCard icon={<BarChart3 className="text-success" />} label="Avg. Open Rate" value={`${stats.engagement}%`} sub="Top Performing" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Active Campaigns */}
        <div className="lg:col-span-2">
          <h2 className="text-xl font-bold mb-6">Active Campaigns</h2>
          <div className="glass p-6 min-h-[400px]">
            {campaigns.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-text-muted opacity-50">
                <Mail size={48} className="mb-4" />
                <p>No campaigns found. Start your first campaign to see results here!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {campaigns.map(c => (
                  <div key={c._id} className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex justify-between mb-2">
                      <h3 className="font-semibold">{c.name}</h3>
                      <span className={`text-xs px-2 py-1 rounded-full ${c.status === 'completed' ? 'bg-success/20 text-success' : 'bg-primary/20 text-primary'}`}>
                        {c.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-500" 
                        style={{ width: `${c.progress || 0}%` }}
                      />
                    </div>
                    <div className="flex justify-between mt-2 text-xs text-text-muted">
                      <span>{c.progress || 0}% Sent</span>
                      <span>{c.sent_count || 0} Success / {c.failed_count || 0} Failed</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* System Health */}
        <div>
          <h2 className="text-xl font-bold mb-6">System Health</h2>
          <div className="glass p-6 space-y-6">
            <HealthItem label="SMTP Server" status="Checking..." />
            <HealthItem label="Socket Connection" status="Connected" active />
            <HealthItem label="Database" status="Synced" active />
            
            <div className="mt-8 p-4 rounded-xl bg-primary/10 border border-primary/20">
              <p className="text-xs text-primary font-semibold mb-1">PRO TIP</p>
              <p className="text-xs opacity-70">Use a delay of 5s+ for bulk sends to avoid being flagged as spam by providers.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              className="glass w-full max-w-2xl p-8 relative overflow-hidden"
            >
              <h2 className="text-2xl font-bold mb-2">New Campaign</h2>
              <p className="text-text-muted mb-8">Configure your message and recipients</p>
              
              <form onSubmit={handleLaunch} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold uppercase text-text-muted block mb-2">Campaign Name</label>
                    <input 
                      required placeholder="e.g. Q2 Product Launch" 
                      value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase text-text-muted block mb-2">Email Subject</label>
                    <input 
                      required placeholder="Catchy subject line..." 
                      value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-text-muted block mb-2">Email Content (HTML Supported)</label>
                  <textarea 
                    rows="6" placeholder="Hi {{name}}, welcome to our platform!"
                    value={formData.body} onChange={e => setFormData({...formData, body: e.target.value})}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div className="border-2 border-dashed border-white/10 rounded-2xl p-4 text-center">
                      <p className="text-xs text-text-muted mb-2">Recipients (CSV/Excel)</p>
                      <input type="file" accept=".csv,.xlsx" onChange={e => setRecipientsFile(e.target.files[0])} className="text-xs" />
                   </div>
                   <div className="border-2 border-dashed border-white/10 rounded-2xl p-4 text-center">
                      <p className="text-xs text-text-muted mb-2">Attachments</p>
                      <input type="file" multiple onChange={e => setAttachments(Array.from(e.target.files))} className="text-xs" />
                   </div>
                </div>

                <div className="flex justify-between items-center pt-4">
                  <div className="flex items-center gap-4">
                    <select 
                      className="text-xs w-32"
                      value={formData.provider} onChange={e => setFormData({...formData, provider: e.target.value})}
                    >
                      <option value="smtp">SMTP</option>
                      <option value="brevo">Brevo API</option>
                      <option value="sendgrid">SendGrid</option>
                    </select>
                    <input 
                      type="number" className="text-xs w-20" placeholder="Delay (s)" 
                      value={formData.delay} onChange={e => setFormData({...formData, delay: e.target.value})}
                    />
                  </div>
                  <div className="flex gap-4">
                    <button type="button" onClick={() => setShowModal(false)} className="px-6 py-2 rounded-xl hover:bg-white/5">Cancel</button>
                    <button disabled={loading} type="submit" className="btn-primary">
                      {loading ? 'Launching...' : 'Launch Now'} <Send size={18} />
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatCard({ icon, label, value, sub }) {
  return (
    <div className="glass stat-card">
      <div className="flex justify-between items-start mb-4">
        <div className="p-3 bg-white/5 rounded-xl">{icon}</div>
        <span className="text-xs font-semibold opacity-50">{sub}</span>
      </div>
      <p className="text-text-muted text-sm mb-1">{label}</p>
      <h3 className="text-4xl font-bold">{value}</h3>
    </div>
  );
}

function HealthItem({ label, status, active }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-sm opacity-70">{label}</span>
      <div className="flex items-center gap-2">
        <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-success' : 'bg-error animate-pulse'}`} />
        <span className={`text-xs font-medium ${active ? 'text-success' : 'text-text-muted'}`}>{status}</span>
      </div>
    </div>
  );
}
