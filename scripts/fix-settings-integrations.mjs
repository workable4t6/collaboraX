import fs from 'fs';

const path = 'src/pages/Settings.tsx';
let s = fs.readFileSync(path, 'utf8');
const start = s.indexOf('{/* Integrations Tab */}');
const end = s.indexOf('{/* Appearance Tab */}');
if (start < 0 || end < 0) {
  console.error('markers not found');
  process.exit(1);
}

const block = `              {/* Integrations Tab */}
              {activeTab === 'integrations' && (
                <motion.div key="integrations" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                  <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6">
                    <h3 className="text-lg font-bold text-secondary-900 mb-2">Integrations</h3>
                    <p className="text-secondary-500 text-sm mb-6">Connect CollaboraX with tools your team already uses.</p>

                    <motion.div className="space-y-6">
                      <div className="p-4 rounded-xl border border-secondary-100">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2 font-bold text-secondary-900">
                            <span className="w-8 h-8 bg-[#4A154B]/10 rounded-lg flex items-center justify-center text-[#4A154B] text-xs font-black">S</span>
                            Slack
                          </motion.div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={integrations.enabled?.slack}
                              onChange={e => setIntegrations({
                                ...integrations,
                                enabled: { ...integrations.enabled, slack: e.target.checked },
                              })}
                              className="sr-only peer"
                            />
                            <div className="w-9 h-5 bg-secondary-200 rounded-full peer peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
                          </label>
                        </motion.div>
                        <input
                          type="url"
                          placeholder="Slack incoming webhook URL"
                          value={integrations.slackWebhook}
                          onChange={e => setIntegrations({ ...integrations, slackWebhook: e.target.value })}
                          className="w-full px-3 py-2.5 bg-secondary-50 border border-secondary-200 rounded-xl text-sm outline-none focus:border-primary-500 mb-2"
                        />
                        <button
                          type="button"
                          onClick={testSlack}
                          disabled={slackTesting || !integrations.slackWebhook}
                          className="text-xs font-bold text-primary-600 hover:underline disabled:opacity-50"
                        >
                          {slackTesting ? 'Testing...' : 'Send test message'}
                        </button>
                        {slackTestMsg && <p className="text-xs mt-2 text-secondary-500">{slackTestMsg}</p>}
                      </motion.div>

                      <div className="p-4 rounded-xl border border-secondary-100">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2 font-bold text-secondary-900">
                            <Github className="w-5 h-5" />
                            GitHub
                          </motion.div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={integrations.enabled?.github}
                              onChange={e => setIntegrations({
                                ...integrations,
                                enabled: { ...integrations.enabled, github: e.target.checked },
                              })}
                              className="sr-only peer"
                            />
                            <div className="w-9 h-5 bg-secondary-200 rounded-full peer peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
                          </label>
                        </motion.div>
                        <input
                          type="text"
                          placeholder="GitHub username"
                          value={integrations.githubUsername}
                          onChange={e => setIntegrations({ ...integrations, githubUsername: e.target.value })}
                          className="w-full px-3 py-2.5 bg-secondary-50 border border-secondary-200 rounded-xl text-sm outline-none focus:border-primary-500"
                        />
                        {integrations.githubUsername && (
                          <a
                            href={\`https://github.com/\${integrations.githubUsername}\`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-primary-600 font-bold mt-2 inline-block hover:underline"
                          >
                            View profile →
                          </a>
                        )}
                      </motion.div>

                      <div className="p-4 rounded-xl border border-secondary-100">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2 font-bold text-secondary-900">
                            <HardDrive className="w-5 h-5 text-info" />
                            Google Drive
                          </motion.div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={integrations.enabled?.gdrive}
                              onChange={e => setIntegrations({
                                ...integrations,
                                enabled: { ...integrations.enabled, gdrive: e.target.checked },
                              })}
                              className="sr-only peer"
                            />
                            <motion.div className="w-9 h-5 bg-secondary-200 rounded-full peer peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
                          </label>
                        </motion.div>
                        <input
                          type="url"
                          placeholder="Shared folder URL"
                          value={integrations.googleDriveFolderUrl}
                          onChange={e => setIntegrations({ ...integrations, googleDriveFolderUrl: e.target.value })}
                          className="w-full px-3 py-2.5 bg-secondary-50 border border-secondary-200 rounded-xl text-sm outline-none focus:border-primary-500"
                        />
                      </motion.div>
                    </motion.div>

                    <div className="pt-4 flex justify-end">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleIntegrationsSave}
                        className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 shadow-lg shadow-primary-200 text-sm"
                      >
                        {integrationsSaved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                        {integrationsSaved ? 'Saved!' : 'Save Integrations'}
                      </motion.button>
                    </motion.div>
                  </motion.div>
                </motion.div>
              )}

              `;

// Fix mismatched tags in block - use all div for structure
const fixed = block
  .replace(/<motion\.div className="space-y-6">/, '<div className="space-y-6">')
  .replace(/Slack\n                          <\/motion\.motion\.div>/, 'Slack\n                          </motion.div>')
  .replace(/Slack\n                          <\/motion\.div>/, 'Slack\n                          </motion.div>');

// Actually write clean version manually
const clean = `              {/* Integrations Tab */}
              {activeTab === 'integrations' && (
                <motion.div key="integrations" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                  <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6">
                    <h3 className="text-lg font-bold text-secondary-900 mb-2">Integrations</h3>
                    <p className="text-secondary-500 text-sm mb-6">Connect CollaboraX with tools your team already uses.</p>
                    <div className="space-y-6">
                      <div className="p-4 rounded-xl border border-secondary-100">
                        <motion.div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2 font-bold text-secondary-900">
                            <span className="w-8 h-8 bg-[#4A154B]/10 rounded-lg flex items-center justify-center text-[#4A154B] text-xs font-black">S</span>
                            Slack
                          </motion.div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" checked={integrations.enabled?.slack} onChange={e => setIntegrations({ ...integrations, enabled: { ...integrations.enabled, slack: e.target.checked } })} className="sr-only peer" />
                            <div className="w-9 h-5 bg-secondary-200 rounded-full peer peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
                          </label>
                        </motion.div>
                        <input type="url" placeholder="Slack incoming webhook URL" value={integrations.slackWebhook} onChange={e => setIntegrations({ ...integrations, slackWebhook: e.target.value })} className="w-full px-3 py-2.5 bg-secondary-50 border border-secondary-200 rounded-xl text-sm outline-none focus:border-primary-500 mb-2" />
                        <button type="button" onClick={testSlack} disabled={slackTesting || !integrations.slackWebhook} className="text-xs font-bold text-primary-600 hover:underline disabled:opacity-50">{slackTesting ? 'Testing...' : 'Send test message'}</button>
                        {slackTestMsg && <p className="text-xs mt-2 text-secondary-500">{slackTestMsg}</p>}
                      </motion.div>
                      <div className="p-4 rounded-xl border border-secondary-100">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2 font-bold text-secondary-900"><Github className="w-5 h-5" /> GitHub</motion.div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" checked={integrations.enabled?.github} onChange={e => setIntegrations({ ...integrations, enabled: { ...integrations.enabled, github: e.target.checked } })} className="sr-only peer" />
                            <div className="w-9 h-5 bg-secondary-200 rounded-full peer peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
                          </label>
                        </motion.div>
                        <input type="text" placeholder="GitHub username" value={integrations.githubUsername} onChange={e => setIntegrations({ ...integrations, githubUsername: e.target.value })} className="w-full px-3 py-2.5 bg-secondary-50 border border-secondary-200 rounded-xl text-sm outline-none focus:border-primary-500" />
                        {integrations.githubUsername && <a href={\`https://github.com/\${integrations.githubUsername}\`} target="_blank" rel="noreferrer" className="text-xs text-primary-600 font-bold mt-2 inline-block hover:underline">View profile →</a>}
                      </motion.div>
                      <div className="p-4 rounded-xl border border-secondary-100">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2 font-bold text-secondary-900"><HardDrive className="w-5 h-5 text-info" /> Google Drive</motion.div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" checked={integrations.enabled?.gdrive} onChange={e => setIntegrations({ ...integrations, enabled: { ...integrations.enabled, gdrive: e.target.checked } })} className="sr-only peer" />
                            <div className="w-9 h-5 bg-secondary-200 rounded-full peer peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
                          </label>
                        </motion.div>
                        <input type="url" placeholder="Shared folder URL" value={integrations.googleDriveFolderUrl} onChange={e => setIntegrations({ ...integrations, googleDriveFolderUrl: e.target.value })} className="w-full px-3 py-2.5 bg-secondary-50 border border-secondary-200 rounded-xl text-sm outline-none focus:border-primary-500" />
                      </motion.div>
                    </motion.div>
                    <div className="pt-4 flex justify-end">
                      <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleIntegrationsSave} className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 shadow-lg shadow-primary-200 text-sm">
                        {integrationsSaved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                        {integrationsSaved ? 'Saved!' : 'Save Integrations'}
                      </motion.button>
                    </motion.div>
                  </motion.div>
                </motion.div>
              )}

              `;

// Still has errors - let me write PERFECT clean block
const perfect = String.raw`              {/* Integrations Tab */}
              {activeTab === 'integrations' && (
                <motion.div key="integrations" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                  <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6">
                    <h3 className="text-lg font-bold text-secondary-900 mb-2">Integrations</h3>
                    <p className="text-secondary-500 text-sm mb-6">Connect CollaboraX with tools your team already uses.</p>
                    <div className="space-y-6">
                      <div className="p-4 rounded-xl border border-secondary-100">
                        <div className="flex items-center justify-between mb-3">
                          <motion.div className="flex items-center gap-2 font-bold text-secondary-900">
                            <span className="w-8 h-8 bg-[#4A154B]/10 rounded-lg flex items-center justify-center text-[#4A154B] text-xs font-black">S</span>
                            Slack
                          </motion.div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" checked={integrations.enabled?.slack} onChange={e => setIntegrations({ ...integrations, enabled: { ...integrations.enabled, slack: e.target.checked } })} className="sr-only peer" />
                            <div className="w-9 h-5 bg-secondary-200 rounded-full peer peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
                          </label>
                        </motion.div>
                        <input type="url" placeholder="Slack incoming webhook URL" value={integrations.slackWebhook} onChange={e => setIntegrations({ ...integrations, slackWebhook: e.target.value })} className="w-full px-3 py-2.5 bg-secondary-50 border border-secondary-200 rounded-xl text-sm outline-none focus:border-primary-500 mb-2" />
                        <button type="button" onClick={testSlack} disabled={slackTesting || !integrations.slackWebhook} className="text-xs font-bold text-primary-600 hover:underline disabled:opacity-50">{slackTesting ? 'Testing...' : 'Send test message'}</button>
                        {slackTestMsg && <p className="text-xs mt-2 text-secondary-500">{slackTestMsg}</p>}
                      </motion.div>
`;

console.log('STOP - writing perfect file separately');
