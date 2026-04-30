import React, { useState, useRef, useEffect, type ChangeEvent, type KeyboardEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Variants } from 'framer-motion';
import { Mail, Lock, User, Eye, EyeOff, Github, Chrome, Facebook, Linkedin, ArrowRight, Sparkles, Check, X, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { useLogin, useRegister, useResendOtp, useVerifyOtp } from '../hooks/useAuth';

type VerificationStatus = 'idle' | 'success' | 'error';

interface FormData {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
}

const AnimatedLoginRegister: React.FC = () => {
    const navigate = useNavigate();
    const registerMutation = useRegister();
    const loginMutation = useLogin();
    const verifyMutation = useVerifyOtp();
    const resendMutation = useResendOtp();

    const [isLogin, setIsLogin] = useState<boolean>(true);
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
    const [isTransitioning, setIsTransitioning] = useState<boolean>(false);
    const [showOtpModal, setShowOtpModal] = useState<boolean>(false);
    const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
    const [otpTimer, setOtpTimer] = useState<number>(60);
    const [canResend, setCanResend] = useState<boolean>(false);
    const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>('idle');
    const [formError, setFormError] = useState<string | null>(null);
    const [loginInvalidCreds, setLoginInvalidCreds] = useState<boolean>(false);
    const [otpError, setOtpError] = useState<string | null>(null);

    const [formData, setFormData] = useState<FormData>({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
    });

    const otpRefs = useRef<HTMLInputElement[]>([]);

    useEffect(() => {
        let interval: ReturnType<typeof setInterval> | undefined;

        if (showOtpModal && otpTimer > 0) {
            interval = setInterval(() => {
                setOtpTimer((prev) => {
                    if (prev <= 1) {
                        setCanResend(true);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }

        return () => { if (interval) clearInterval(interval); };
    }, [showOtpModal, otpTimer]);

    const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
        setFormData((prev) => ({
            ...prev,
            [e.target.name]: e.target.value,
        }));
        setFormError(null);
        setLoginInvalidCreds(false);
    };

    const handleOtpChange = (index: number, value: string) => {
        if (value.length > 1) return;
        if (value && !/^\d$/.test(value)) return;

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);
        setOtpError(null);

        if (value && index < 5) {
            otpRefs.current[index + 1]?.focus();
        }
    };

    const handleOtpKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            otpRefs.current[index - 1]?.focus();
        }
    };

    const openOtpModal = () => {
        setOtp(['', '', '', '', '', '']);
        setOtpTimer(60);
        setCanResend(false);
        setVerificationStatus('idle');
        setOtpError(null);
        setShowOtpModal(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);
        setLoginInvalidCreds(false);

        if (isLogin) {
            loginMutation.mutate(
                { email: formData.email, password: formData.password },
                {
                    onSuccess: () => navigate('/chat'),
                    onError: (err) => {
                        const ax = err as AxiosError<{ message?: string; code?: string }>;
                        if (ax.response?.data?.code === 'NOT_VERIFIED') {
                            openOtpModal();
                            return;
                        }
                        if (ax.response?.status === 401) {
                            setLoginInvalidCreds(true);
                        }
                        setFormError(
                            ax.response?.data?.message ||
                            (ax.message === 'Network Error'
                                ? "Can't reach the server. Is the backend running?"
                                : 'Login failed')
                        );
                    },
                }
            );
        } else {
            if (formData.password !== formData.confirmPassword) {
                setFormError('Passwords do not match');
                return;
            }
            if (formData.password.length < 6) {
                setFormError('Password must be at least 6 characters');
                return;
            }
            registerMutation.mutate(
                {
                    name: formData.name,
                    email: formData.email,
                    password: formData.password,
                },
                {
                    onSuccess: () => openOtpModal(),
                    onError: (err) => {
                        const ax = err as AxiosError<{ message?: string }>;
                        setFormError(ax.response?.data?.message || 'Registration failed');
                    },
                }
            );
        }
    };

    const handleOtpSubmit = () => {
        const code = otp.join('');
        if (code.length !== 6) return;
        setOtpError(null);

        verifyMutation.mutate(
            { email: formData.email, code },
            {
                onSuccess: () => {
                    setVerificationStatus('success');
                    setTimeout(() => {
                        setShowOtpModal(false);
                        navigate('/chat');
                    }, 900);
                },
                onError: (err) => {
                    setVerificationStatus('error');
                    const ax = err as AxiosError<{ message?: string }>;
                    setOtpError(ax.response?.data?.message || 'Invalid code');
                    setTimeout(() => {
                        setVerificationStatus('idle');
                        setOtp(['', '', '', '', '', '']);
                        otpRefs.current[0]?.focus();
                    }, 1200);
                },
            }
        );
    };

    const handleResendOtp = () => {
        setOtpError(null);
        resendMutation.mutate(formData.email, {
            onSuccess: () => {
                setOtpTimer(60);
                setCanResend(false);
                setOtp(['', '', '', '', '', '']);
            },
            onError: (err) => {
                const ax = err as AxiosError<{ message?: string }>;
                setOtpError(ax.response?.data?.message || 'Failed to resend');
            },
        });
    };

    const handleToggle = () => {
        setIsTransitioning(true);
        setFormError(null);
        setLoginInvalidCreds(false);
        setTimeout(() => {
            setIsLogin((prev) => !prev);
            setTimeout(() => setIsTransitioning(false), 400);
        }, 600);
    };

    const containerVariants: Variants = {
        hidden: { opacity: 0, scale: 0.9 },
        visible: { opacity: 1, scale: 1 },
    };

    const itemVariants: Variants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 },
    };

    const getCurrentVariant = () => {
        if (isTransitioning) return 'transitioning';
        return isLogin ? 'login' : 'register';
    };

    const formVariants: Variants = {
        hidden: { opacity: 0, x: isLogin ? 50 : -50 },
        visible: {
            opacity: 1,
            x: 0,
            transition: {
                duration: 0.6,
                ease: 'easeOut',
                staggerChildren: 0.1,
            },
        },
        exit: {
            opacity: 0,
            x: isLogin ? -50 : 50,
            transition: { duration: 0.3 },
        },
    };

    const panelVariants: Variants = {
        login: {
            x: 0,
            width: '50%',
            borderRadius: isTransitioning ? '0px' : '0 200px 200px 0',
            transition: {
                x: { duration: 0.8, ease: [0.4, 0, 0.2, 1] as [number, number, number, number] },
                width: { duration: 0.8, ease: [0.4, 0, 0.2, 1] as [number, number, number, number] },
                borderRadius: { duration: 0.4, delay: isTransitioning ? 0 : 0.4 },
            },
        },
        register: {
            x: 0,
            width: '50%',
            borderRadius: isTransitioning ? '0px' : '200px 0 0 200px',
            transition: {
                x: { duration: 0.8, ease: [0.4, 0, 0.2, 1] as [number, number, number, number] },
                width: { duration: 0.8, ease: [0.4, 0, 0.2, 1] as [number, number, number, number] },
                borderRadius: { duration: 0.4, delay: isTransitioning ? 0 : 0.4 },
            },
        },
        transitioning: {
            x: 0,
            width: '100%',
            borderRadius: '0px',
            transition: { duration: 0.6, ease: [0.4, 0, 0.2, 1] as [number, number, number, number] },
        },
    };

    const socialIcons: {
        icon: React.FC<{ className?: string }>;
        color: string;
        bg: string;
        shadow: string;
    }[] = [
            { icon: Chrome, color: 'hover:text-blue-500', bg: 'hover:bg-blue-50', shadow: 'hover:shadow-blue-200' },
            { icon: Facebook, color: 'hover:text-blue-600', bg: 'hover:bg-blue-50', shadow: 'hover:shadow-blue-200' },
            { icon: Github, color: 'hover:text-gray-800', bg: 'hover:bg-gray-50', shadow: 'hover:shadow-gray-200' },
            { icon: Linkedin, color: 'hover:text-blue-700', bg: 'hover:bg-blue-50', shadow: 'hover:shadow-blue-200' },
        ];

    const isSubmitting = isLogin ? loginMutation.isPending : registerMutation.isPending;
    const isVerifying = verifyMutation.isPending;

    return (
        <>
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 via-blue-100 to-blue-100 p-6 relative overflow-hidden">
                {/* Animated background elements */}
                <div className="absolute inset-0 overflow-hidden">
                    <motion.div
                        animate={{ rotate: 360, scale: [1, 1.1, 1] }}
                        transition={{
                            rotate: { duration: 20, repeat: Infinity, ease: 'linear' },
                            scale: { duration: 4, repeat: Infinity, ease: 'easeInOut' },
                        }}
                        className="absolute -top-40 -left-40 w-80 h-80 bg-gradient-to-r from-blue-400/30 to-blue-400/30 rounded-full blur-3xl"
                    />
                    <motion.div
                        animate={{ rotate: -360, scale: [1, 1.2, 1] }}
                        transition={{
                            rotate: { duration: 25, repeat: Infinity, ease: 'linear' },
                            scale: { duration: 5, repeat: Infinity, ease: 'easeInOut' },
                        }}
                        className="absolute -bottom-40 -right-40 w-96 h-96 bg-gradient-to-r from-blue-400/30 to-blue-400/30 rounded-full blur-3xl"
                    />
                    <motion.div
                        animate={{ rotate: 180, scale: [1, 1.15, 1] }}
                        transition={{
                            rotate: { duration: 30, repeat: Infinity, ease: 'linear' },
                            scale: { duration: 6, repeat: Infinity, ease: 'easeInOut' },
                        }}
                        className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-gradient-to-r from-blue-400/25 to-blue-400/25 rounded-full blur-3xl"
                    />
                </div>

                <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    className="relative w-full max-w-5xl h-auto md:h-[600px] bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden flex border border-white/30"
                >
                    {/* Animated Panel — desktop only; on mobile we render an inline switch link */}
                    <motion.div
                        variants={panelVariants}
                        animate={getCurrentVariant()}
                        style={{
                            position: 'absolute',
                            height: '100%',
                            zIndex: 10,
                            left: isLogin && !isTransitioning ? 0 : isTransitioning ? 0 : '50%',
                        }}
                        className="hidden md:flex flex-col justify-center items-center p-10 text-white bg-gradient-to-br from-blue-500 via-blue-600 to-blue-600 shadow-2xl relative overflow-hidden"
                    >
                        <div className="absolute inset-0 opacity-20">
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 50, repeat: Infinity, ease: 'linear' }}
                                className="absolute top-10 left-10 w-32 h-32 border border-white/30 rounded-full"
                            />
                            <motion.div
                                animate={{ rotate: -360 }}
                                transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
                                className="absolute bottom-10 right-10 w-24 h-24 border border-white/20 rounded-full"
                            />
                            <motion.div
                                animate={{ scale: [1, 1.2, 1] }}
                                transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
                                className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-40 h-40 border border-white/10 rounded-full"
                            />
                        </div>

                        <AnimatePresence mode="wait">
                            {!isTransitioning && (
                                <motion.div
                                    key={isLogin ? 'login-panel' : 'register-panel'}
                                    initial={{ opacity: 0, y: 30, scale: 0.9 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -30, scale: 0.9 }}
                                    transition={{ duration: 0.5 }}
                                    className="text-center relative z-10"
                                >
                                    <motion.div
                                        animate={{ rotate: [0, 10, -10, 0], scale: [1, 1.1, 1] }}
                                        transition={{
                                            rotate: { duration: 2, repeat: Infinity, ease: 'easeInOut' },
                                            scale: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
                                        }}
                                        className="mb-6"
                                    >
                                        <div className="relative">
                                            <Sparkles className="w-16 h-16 mx-auto mb-4 drop-shadow-lg" />
                                            <motion.div
                                                animate={{ scale: [0, 1, 0] }}
                                                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                                                className="absolute -top-2 -right-2 w-4 h-4 bg-yellow-300 rounded-full"
                                            />
                                            <motion.div
                                                animate={{ scale: [0, 1, 0] }}
                                                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
                                                className="absolute -bottom-2 -left-2 w-3 h-3 bg-blue-300 rounded-full"
                                            />
                                        </div>
                                    </motion.div>

                                    <motion.h2
                                        className="text-4xl font-bold mb-4 bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent"
                                        initial={{ scale: 0.8 }}
                                        animate={{ scale: 1 }}
                                        transition={{ duration: 0.5, delay: 0.2 }}
                                    >
                                        {isLogin ? 'Hello, Welcome!' : 'Welcome Back!'}
                                    </motion.h2>

                                    <motion.p
                                        className="mb-8 text-blue-100 text-lg"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ duration: 0.5, delay: 0.3 }}
                                    >
                                        {isLogin ? "Don't have an account?" : 'Already have an account?'}
                                    </motion.p>

                                    <motion.button
                                        onClick={handleToggle}
                                        disabled={isTransitioning}
                                        className="group relative border-2 border-white px-8 py-3 rounded-full font-semibold overflow-hidden transition-all duration-300 disabled:opacity-50 bg-white/10 backdrop-blur-sm hover:bg-white/20"
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        initial={{ y: 20, opacity: 0 }}
                                        animate={{ y: 0, opacity: 1 }}
                                        transition={{ duration: 0.5, delay: 0.4 }}
                                    >
                                        <motion.div
                                            className="absolute inset-0 bg-gradient-to-r from-white to-blue-100"
                                            initial={{ x: '-100%' }}
                                            whileHover={{ x: 0 }}
                                            transition={{ duration: 0.3 }}
                                        />
                                        <span className="relative z-10 group-hover:text-blue-600 transition-colors duration-300 flex items-center">
                                            {isLogin ? 'Register' : 'Sign In'}
                                            <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                                        </span>
                                    </motion.button>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {isTransitioning && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.8 }}
                                className="text-center relative z-10"
                            >
                                <motion.div
                                    animate={{ rotate: 360 }}
                                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                    className="w-16 h-16 border-4 border-white border-t-transparent rounded-full mx-auto mb-4"
                                />
                                <h3 className="text-2xl font-bold">Switching...</h3>
                                <motion.div
                                    animate={{ width: ['0%', '100%'] }}
                                    transition={{ duration: 1.2, ease: 'easeInOut' }}
                                    className="h-1 bg-white/50 rounded-full mt-4 mx-auto max-w-32"
                                />
                            </motion.div>
                        )}
                    </motion.div>

                    {/* Form Section */}
                    <div className="w-full flex">
                        <div className={`w-full md:w-1/2 flex items-center justify-center p-6 md:p-8 z-0 transition-all duration-800 ${isLogin ? 'md:order-last' : 'md:order-first'} ${isTransitioning ? 'opacity-30' : 'opacity-100'}`}>
                            <AnimatePresence mode="wait">
                                {!isTransitioning && (
                                    <motion.form
                                        key={isLogin ? 'login-form' : 'register-form'}
                                        variants={formVariants}
                                        initial="hidden"
                                        animate="visible"
                                        exit="exit"
                                        onSubmit={handleSubmit}
                                        className="w-full max-w-sm"
                                    >
                                        <motion.div variants={itemVariants} className="text-center mb-8">
                                            <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-blue-600 bg-clip-text text-transparent mb-2">
                                                {isLogin ? 'Login' : 'Create Account'}
                                            </h2>
                                            <p className="text-gray-600">
                                                {isLogin ? 'Welcome back! Please sign in.' : 'Join us today! Create your account.'}
                                            </p>
                                        </motion.div>

                                        <div className="space-y-4">
                                            {!isLogin && (
                                                <motion.div variants={itemVariants} className="relative group">
                                                    <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-blue-500 transition-colors" />
                                                    <motion.input
                                                        type="text"
                                                        name="name"
                                                        placeholder="Full Name"
                                                        value={formData.name}
                                                        onChange={handleInputChange}
                                                        required
                                                        minLength={2}
                                                        className="w-full pl-12 pr-4 py-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 bg-gray-50 focus:bg-white"
                                                        whileFocus={{ scale: 1.02 }}
                                                        transition={{ duration: 0.2 }}
                                                    />
                                                </motion.div>
                                            )}

                                            <motion.div variants={itemVariants} className="relative group">
                                                <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-blue-500 transition-colors" />
                                                <motion.input
                                                    type="email"
                                                    name="email"
                                                    placeholder="Email Address"
                                                    value={formData.email}
                                                    onChange={handleInputChange}
                                                    required
                                                    className="w-full pl-12 pr-4 py-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 bg-gray-50 focus:bg-white"
                                                    whileFocus={{ scale: 1.02 }}
                                                    transition={{ duration: 0.2 }}
                                                />
                                            </motion.div>

                                            <motion.div variants={itemVariants} className="relative group">
                                                <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-blue-500 transition-colors" />
                                                <motion.input
                                                    type={showPassword ? 'text' : 'password'}
                                                    name="password"
                                                    placeholder="Password"
                                                    value={formData.password}
                                                    onChange={handleInputChange}
                                                    required
                                                    minLength={isLogin ? 1 : 6}
                                                    className="w-full pl-12 pr-12 py-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 bg-gray-50 focus:bg-white"
                                                    whileFocus={{ scale: 1.02 }}
                                                    transition={{ duration: 0.2 }}
                                                />
                                                <motion.button
                                                    type="button"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                                    whileHover={{ scale: 1.1 }}
                                                    whileTap={{ scale: 0.9 }}
                                                >
                                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                                </motion.button>
                                            </motion.div>

                                            {!isLogin && (
                                                <motion.div variants={itemVariants} className="relative group">
                                                    <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-blue-500 transition-colors" />
                                                    <motion.input
                                                        type={showConfirmPassword ? 'text' : 'password'}
                                                        name="confirmPassword"
                                                        placeholder="Confirm Password"
                                                        value={formData.confirmPassword}
                                                        onChange={handleInputChange}
                                                        required
                                                        className="w-full pl-12 pr-12 py-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 bg-gray-50 focus:bg-white"
                                                        whileFocus={{ scale: 1.02 }}
                                                        transition={{ duration: 0.2 }}
                                                    />
                                                    <motion.button
                                                        type="button"
                                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                                        whileHover={{ scale: 1.1 }}
                                                        whileTap={{ scale: 0.9 }}
                                                    >
                                                        {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                                    </motion.button>
                                                </motion.div>
                                            )}
                                        </div>

                                        {formError && (
                                            <motion.p
                                                initial={{ opacity: 0, y: -5 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mt-4"
                                            >
                                                {formError}
                                                {isLogin && loginInvalidCreds && (
                                                    <>
                                                        {' '}
                                                        <button
                                                            type="button"
                                                            onClick={handleToggle}
                                                            disabled={isTransitioning}
                                                            className="ml-1 text-blue-600 font-semibold underline hover:text-blue-700 disabled:opacity-50"
                                                        >
                                                            Register instead?
                                                        </button>
                                                    </>
                                                )}
                                            </motion.p>
                                        )}

                                        {isLogin && (
                                            <motion.div variants={itemVariants} className="text-right mt-4">
                                                <motion.a
                                                    href="#"
                                                    className="text-sm text-blue-500 hover:text-blue-700 font-medium transition-colors"
                                                    whileHover={{ scale: 1.05 }}
                                                >
                                                    Forgot password?
                                                </motion.a>
                                            </motion.div>
                                        )}

                                        <motion.button
                                            variants={itemVariants}
                                            type="submit"
                                            disabled={isSubmitting}
                                            className="w-full mt-6 py-4 bg-gradient-to-r from-blue-500 via-blue-600 to-blue-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl disabled:opacity-70 disabled:cursor-not-allowed transition-all duration-300 relative overflow-hidden group"
                                            whileHover={{ scale: 1.02, boxShadow: '0 20px 25px -5px rgba(59, 130, 246, 0.3)' }}
                                            whileTap={{ scale: 0.98 }}
                                        >
                                            <motion.div
                                                className="absolute inset-0 bg-gradient-to-r from-blue-600 via-blue-700 to-blue-700"
                                                initial={{ x: '-100%' }}
                                                whileHover={{ x: 0 }}
                                                transition={{ duration: 0.3 }}
                                            />
                                            <span className="relative z-10 flex items-center justify-center">
                                                {isSubmitting ? (
                                                    <motion.div
                                                        animate={{ rotate: 360 }}
                                                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                                        className="w-6 h-6 border-2 border-white border-t-transparent rounded-full"
                                                    />
                                                ) : (
                                                    <>
                                                        {isLogin ? 'Sign In' : 'Create Account'}
                                                        <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                                                    </>
                                                )}
                                            </span>
                                        </motion.button>

                                        {/* Mobile-only switch link (replaces the animated panel button) */}
                                        <motion.p
                                            variants={itemVariants}
                                            className="md:hidden text-center text-sm text-gray-600 mt-5"
                                        >
                                            {isLogin ? "Don't have an account? " : "Already have an account? "}
                                            <button
                                                type="button"
                                                onClick={handleToggle}
                                                disabled={isTransitioning}
                                                className="text-blue-600 font-semibold hover:underline disabled:opacity-50"
                                            >
                                                {isLogin ? 'Register' : 'Sign In'}
                                            </button>
                                        </motion.p>

                                        {isLogin && (
                                            <motion.div variants={itemVariants} className="mt-8">
                                                <div className="relative">
                                                    <div className="absolute inset-0 flex items-center">
                                                        <div className="w-full border-t border-gray-200"></div>
                                                    </div>
                                                    <div className="relative flex justify-center text-sm">
                                                        <span className="px-4 bg-white text-gray-500">or continue with</span>
                                                    </div>
                                                </div>

                                                <div className="mt-6 flex justify-center space-x-4">
                                                    {socialIcons.map((social, index) => (
                                                        <motion.button
                                                            key={index}
                                                            type="button"
                                                            className={`p-3 rounded-full border-2 border-gray-200 text-gray-600 transition-all duration-300 ${social.color} ${social.bg} ${social.shadow} hover:shadow-lg`}
                                                            whileHover={{ scale: 1.1, y: -2 }}
                                                            whileTap={{ scale: 0.9 }}
                                                            initial={{ opacity: 0, y: 20 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            transition={{ delay: 0.1 * index }}
                                                        >
                                                            <social.icon className="w-5 h-5" />
                                                        </motion.button>
                                                    ))}
                                                </div>
                                            </motion.div>
                                        )}
                                    </motion.form>
                                )}
                            </AnimatePresence>
                        </div>

                        <div className="hidden md:block w-1/2" />
                    </div>
                </motion.div>
            </div>

            {/* OTP Verification Modal */}
            <AnimatePresence>
                {showOtpModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
                        onClick={(e) => e.target === e.currentTarget && setShowOtpModal(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            transition={{ duration: 0.3 }}
                            className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-500/10 to-blue-500/10 rounded-full -translate-y-16 translate-x-16"></div>
                            <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-blue-500/10 to-blue-500/10 rounded-full translate-y-12 -translate-x-12"></div>

                            <motion.button
                                onClick={() => setShowOtpModal(false)}
                                className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                            >
                                <X className="w-5 h-5" />
                            </motion.button>

                            <div className="text-center relative z-10">
                                <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                                    className="w-20 h-20 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg"
                                >
                                    <Mail className="w-10 h-10 text-white" />
                                </motion.div>

                                <motion.h3
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.3 }}
                                    className="text-2xl font-bold text-gray-800 mb-2"
                                >
                                    Verify Your Email
                                </motion.h3>

                                <motion.p
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.4 }}
                                    className="text-gray-600 mb-6"
                                >
                                    We've sent a 6-digit verification code to
                                    <br />
                                    <span className="font-semibold text-blue-600">{formData.email}</span>
                                </motion.p>

                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.5 }}
                                    className="flex justify-center space-x-3 mb-4"
                                >
                                    {otp.map((digit, index) => (
                                        <motion.input
                                            key={index}
                                            ref={(el: HTMLInputElement | null) => { if (el) otpRefs.current[index] = el; }}
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={1}
                                            value={digit}
                                            onChange={(e) => handleOtpChange(index, e.target.value)}
                                            onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                            className={`w-12 h-12 text-center text-xl font-bold border-2 rounded-xl focus:outline-none transition-all duration-300 ${verificationStatus === 'error'
                                                ? 'border-red-500 bg-red-50'
                                                : verificationStatus === 'success'
                                                    ? 'border-green-500 bg-green-50'
                                                    : 'border-gray-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20'
                                                }`}
                                            whileFocus={{ scale: 1.05 }}
                                            disabled={isVerifying || verificationStatus === 'success'}
                                        />
                                    ))}
                                </motion.div>

                                {otpError && (
                                    <p className="text-sm text-red-600 mb-3">{otpError}</p>
                                )}

                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: 0.6 }}
                                    className="mb-6"
                                >
                                    {!canResend ? (
                                        <p className="text-sm text-gray-500">
                                            Resend code in <span className="font-semibold text-blue-600">{otpTimer}s</span>
                                        </p>
                                    ) : (
                                        <motion.button
                                            onClick={handleResendOtp}
                                            disabled={resendMutation.isPending}
                                            className="text-sm text-blue-600 hover:text-blue-700 font-semibold flex items-center justify-center mx-auto transition-colors disabled:opacity-50"
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                        >
                                            <RefreshCw className="w-4 h-4 mr-1" />
                                            Resend Code
                                        </motion.button>
                                    )}
                                </motion.div>

                                <motion.button
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.7 }}
                                    onClick={handleOtpSubmit}
                                    disabled={otp.join('').length !== 6 || isVerifying || verificationStatus === 'success'}
                                    className={`w-full py-4 rounded-xl font-semibold transition-all duration-300 relative overflow-hidden ${verificationStatus === 'success'
                                        ? 'bg-green-500 text-white'
                                        : verificationStatus === 'error'
                                            ? 'bg-red-500 text-white'
                                            : 'bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed'
                                        }`}
                                    whileHover={verificationStatus === 'idle' ? { scale: 1.02 } : {}}
                                    whileTap={verificationStatus === 'idle' ? { scale: 0.98 } : {}}
                                >
                                    {isVerifying ? (
                                        <motion.div
                                            animate={{ rotate: 360 }}
                                            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                            className="w-6 h-6 border-2 border-white border-t-transparent rounded-full mx-auto"
                                        />
                                    ) : verificationStatus === 'success' ? (
                                        <motion.div
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            className="flex items-center justify-center"
                                        >
                                            <Check className="w-6 h-6 mr-2" />
                                            Verified Successfully!
                                        </motion.div>
                                    ) : verificationStatus === 'error' ? (
                                        <motion.div
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            className="flex items-center justify-center"
                                        >
                                            <X className="w-6 h-6 mr-2" />
                                            Invalid Code
                                        </motion.div>
                                    ) : (
                                        'Verify Email'
                                    )}
                                </motion.button>

                                <motion.p
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: 0.8 }}
                                    className="text-xs text-gray-500 mt-4"
                                >
                                    Didn't receive the email? Check your spam folder or contact support.
                                </motion.p>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};

export default AnimatedLoginRegister;
