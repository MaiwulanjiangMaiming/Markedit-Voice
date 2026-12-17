import { mkdirSync, readFileSync, writeFileSync, existsSync, unlinkSync, renameSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const dir = join(homedir(), 'Library/Containers/app.cyan.markedit/Data/Documents/scripts')
const target = join(dir, 'markedit-voice.js')
const signature = '// MarkEdit Voice | local extension\n'
if (!existsSync('/Applications/MarkEdit.app') || process.platform !== 'darwin') throw Error('MarkEdit 未安装在 /Applications')
if (existsSync(target) && !readFileSync(target, 'utf8').startsWith(signature)) {
  throw Error('发现同名文件，已保留原文件。' + target)
}
if (process.argv[2] === 'remove') {
  if (existsSync(target)) unlinkSync(target)
  console.log('已卸载。请重启 MarkEdit。')
} else {
  mkdirSync(dir, {recursive:true})
  const tmp = target + '.' + process.pid + '.tmp'
  writeFileSync(tmp, signature + readFileSync('dist/markedit-voice.js', 'utf8'), {flag:'wx'})
  renameSync(tmp, target)
  console.log('已安装，请重启 MarkEdit。', target)
}
