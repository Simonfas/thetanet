module.exports = {
  apps: [
    {
      name: "thetanet",
      script: "./server.js",
      instances: 1,
      exec_mode: "fork",
      cwd: __dirname,
      env: { NODE_ENV: "production" },
    },
  ],
};
