"use strict";

const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("gongkaoDesktop", {
  isElectron: true,
  platform: process.platform,
});
