import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){const p=dir+'/'+e.name;if(e.isDirectory())walk(p);else if(p.endsWith('.js')){const r=spawnSync(process.execPath,['--check',p],{stdio:'inherit'});if(r.status!==0)process.exit(1)}}}walk('src');console.log('Sintaxis JS OK');
