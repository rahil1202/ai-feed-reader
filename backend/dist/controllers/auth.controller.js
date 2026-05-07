"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authController = void 0;
const auth_service_1 = require("../services/auth.service");
exports.authController = {
    async signUp(req, res) {
        const { email, password, displayName } = req.body;
        const data = await auth_service_1.authService.signUp(email, password, displayName);
        res.status(201).json(data);
    },
    async login(req, res) {
        const { email, password } = req.body;
        const data = await auth_service_1.authService.login(email, password);
        res.json(data);
    }
};
