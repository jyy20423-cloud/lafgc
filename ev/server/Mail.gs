/**
 * EV 충전 알림 메일 보내기 전용 (lift@lafgc.com 계정에서 실행)
 * EV 충전 서버만 쓸 수 있습니다. 메일 보내기 말고는 아무 권한도 쓰지 않습니다.
 */
function doPost(e) {
  var o = { ok: false }, P = PropertiesService.getScriptProperties(), lock = LockService.getScriptLock();
  try {
    var q = JSON.parse(e.postData.contents);
    if (q.a === 'claim') {   // 처음 연결할 때 딱 한 번만 열쇠를 내줌
      lock.waitLock(8000);
      if (P.getProperty('key')) o.err = 'CLAIMED';
      else { var k = Utilities.getUuid() + Utilities.getUuid(); P.setProperty('key', k); o = { ok: true, key: k }; }
      lock.releaseLock();
    } else if (!P.getProperty('key') || q.key !== P.getProperty('key')) o.err = 'KEY';
    else if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(q.to || '')) o.err = 'TO';
    else {
      MailApp.sendEmail({ to: q.to, subject: String(q.subject).slice(0, 200), body: String(q.body), htmlBody: String(q.html), name: String(q.name).slice(0, 80) });
      o = { ok: true, left: MailApp.getRemainingDailyQuota() };
    }
  } catch (x) { o.err = 'FAIL'; console.error(x && x.message || x); }
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return ContentService.createTextOutput('ok'); }
// 권한 승인용: 한 번 실행하면 이 계정으로 하루에 보낼 수 있는 통수를 보여 줍니다
function ready() { console.log('보낼 수 있는 메일: ' + MailApp.getRemainingDailyQuota()); }
