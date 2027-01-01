// The "Do not count my visits" button on /privacy. Pulse's script looks for pulse_opt_out before it stores or sends anything.
document.getElementById('no-count').addEventListener('click', function () {
  document.cookie = 'pulse_opt_out=1; Max-Age=31536000; Path=/; SameSite=Lax; Secure';
  document.cookie = 'pulse_visitor_id=; Max-Age=0; Path=/; SameSite=Lax; Secure';
  document.getElementById('no-count-done').textContent = 'Done. For a year, visits in this browser are not counted.';
});
