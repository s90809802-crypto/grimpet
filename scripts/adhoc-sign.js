// macOS: 애플 개발자 인증서 없이 앱 전체에 임시(ad-hoc) 서명을 다시 붙인다.
// 서명이 깨진 채로 배포되면 M1 이상 맥에서 앱이 아예 실행되지 않는다.
const { execFileSync } = require('node:child_process');
const path = require('node:path');

exports.default = async function adhocSign(context) {
  if (context.electronPlatformName !== 'darwin') return;
  // 두 칩용을 하나로 합치기 전의 임시 앱은 건드리지 않는다 (서명하면 합치기가 실패함). 합쳐진 최종 앱만 서명한다.
  if (/-temp$/.test(context.appOutDir)) return;
  if (!require('node:fs').existsSync(path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`))) return;
  const appPath = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', appPath], { stdio: 'inherit' });
  execFileSync('codesign', ['--verify', '--deep', '--strict', '--verbose=2', appPath], { stdio: 'inherit' });
};
