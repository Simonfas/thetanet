module.exports = {
  apps: [
    {
      name: "thetanet",
      script: "./server.js",
      instances: 1,
      exec_mode: "fork",
      watch: false,
      min_uptime: "10s",
      max_restarts: 5,
      restart_delay: 3000,
      cwd: __dirname,
      env: { NODE_ENV: "production" },
    },
  ],
};
