import fs from 'fs';

const path = 'src/pages/Settings.tsx';
let lines = fs.readFileSync(path, 'utf8').split(/\r?\n/);

lines[571] = '                      </div>';
lines[589] = lines[589].replace('<motion.div', '<div');
lines[591] = '                        </div>';
lines[599] = '                      </div>';
lines[600] = '                    </div>';
lines[602] = lines[602].replace('<motion.div className="pt-4', '<motion.div className="pt-4'.replace('motion.div', 'div'));
lines[602] = lines[602].replace('<motion.div className="pt-4', '<div className="pt-4');
lines[612] = '                    </div>';
lines[613] = '                  </div>';

fs.writeFileSync(path, lines.join('\n'));
console.log('fixed');
