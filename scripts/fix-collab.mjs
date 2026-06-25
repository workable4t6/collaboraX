import fs from 'fs';

const path = 'src/components/TaskCollaboration.tsx';
let s = fs.readFileSync(path, 'utf8');

s = s.replace('<motion.div className="min-w-0">', '<div className="min-w-0">');
s = s.replace(
  '</button>\n      </motion.div>\n\n      <motion.div className="flex border-b',
  '</button>\n      </div>\n\n      <div className="flex border-b'
);
s = s.replace('</motion.div>\n\n      <div className="flex border-b', '</motion.div>\n\n      <div className="flex border-b');
s = s.replace(
  'onClick={onClose} className="p-2 hover:bg-secondary-100 rounded-xl">\n          <X className="w-5 h-5 text-secondary-400" />\n        </button>\n      </motion.div>',
  'onClick={onClose} className="p-2 hover:bg-secondary-100 rounded-xl">\n          <X className="w-5 h-5 text-secondary-400" />\n        </button>\n      </div>'
);
s = s.replace(
  '))}\n      </motion.div>\n\n      <div className="flex-1 overflow-y-auto',
  '))}\n      </div>\n\n      <div className="flex-1 overflow-y-auto'
);
s = s.replace(
  'animate-spin text-primary-500" />\n          </motion.div>\n        ) : tab',
  'animate-spin text-primary-500" />\n          </div>\n        ) : tab'
);
s = s.replace(
  '{timeAgo(c.createdAt)}</p>\n                  </motion.div>\n                </motion.div>',
  '{timeAgo(c.createdAt)}</p>\n                  </motion.div>\n                </motion.div>'
);
s = s.replace(
  '{timeAgo(c.createdAt)}</p>\n                  </motion.div>\n                </motion.div>',
  '{timeAgo(c.createdAt)}</p>\n                  </div>\n                </div>'
);
s = s.replace(
  'No comments yet. Start the conversation.</p>\n            ) : (\n              comments.map',
  'No comments yet. Start the conversation.</p>\n            ) : (\n              comments.map'
);
s = s.replace(
  '))}\n          </motion.div>\n        ) : (\n          <div className="space-y-3">',
  '))}\n          </div>\n        ) : (\n          <div className="space-y-3">'
);
s = s.replace(
  '{(f.size / 1024).toFixed(1)} KB</p>\n                </motion.div>',
  '{(f.size / 1024).toFixed(1)} KB</p>\n                </div>'
);
s = s.replace(
  '))}\n              </motion.div>\n            ))}\n          </motion.div>\n        )}\n      </motion.div>',
  '))}\n              </motion.div>\n            ))}\n          </motion.div>\n        )}\n      </motion.div>'
);
s = s.replace(
  '))}\n              </motion.div>\n            ))}\n          </motion.div>\n        )}\n      </motion.div>',
  '))}\n              </motion.div>\n            ))}\n          </motion.div>\n        )}\n      </motion.div>'
);

// file row and sections
s = s.replace(
  '))}\n              </motion.div>\n            ))}\n          </motion.div>\n        )}\n      </motion.div>\n\n      {tab ===',
  '))}\n              </motion.div>\n            ))}\n          </motion.div>\n        )}\n      </motion.div>\n\n      {tab ==='
);
