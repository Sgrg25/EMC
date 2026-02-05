import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './AILoader.css';

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()";

const DecryptText = ({ text, speed = 50 }) => {
    const [displayText, setDisplayText] = useState('');

    useEffect(() => {
        let iteration = 0;
        const interval = setInterval(() => {
            setDisplayText(prev =>
                text.split("").map((letter, index) => {
                    if (index < iteration) {
                        return text[index];
                    }
                    return CHARS[Math.floor(Math.random() * CHARS.length)];
                }).join("")
            );

            if (iteration >= text.length) {
                clearInterval(interval);
            }

            iteration += 1 / 3; // Slow down the reveal
        }, speed);

        return () => clearInterval(interval);
    }, [text, speed]);

    return <span className="decrypt-text">{displayText}</span>;
};

const AILoader = ({
    active = true,
    text = "INITIALIZING",
    subtext = "Establishing Neural Uplink...",
    fullScreen = true
}) => {
    if (!active) return null;

    return (
        <AnimatePresence>
            <motion.div
                className={fullScreen ? "ai-loader-overlay" : "ai-loader-inline"}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
            >
                <div className="matrix-overlay" />
                <div className="scanline" />

                <div className="ai-loader-rings">
                    <div className="ring ring-outer" />
                    <div className="ring ring-middle" />
                    <div className="ring ring-inner" />
                    <div className="loader-core" />
                </div>

                <div className="loader-text-container">
                    <div className="loader-title">
                        <DecryptText text={text} speed={30} />
                    </div>
                    <div className="loader-subtitle">
                        <span className="cursor" />
                        {subtext}
                    </div>
                </div>
            </motion.div>
        </AnimatePresence>
    );
};

export default AILoader;
