const authService = require('../services/auth.service');

const register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;
        const user = authService.registerUser(name, email, password);
console.log("hello")
        res.status(201).json({ success: true, user })
    }
    catch (err) {
        next(err)
    }
};

module.exports = {
    register
};