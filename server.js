process.umask(0o077);
try {
  const { start } = await import("./app.js");
  start();
} catch {
  console.error("ThetaNet startup failed. Check FORM_KEY_FILE, DATA_DIR, migration and permissions.");
  process.exitCode = 1;
}
