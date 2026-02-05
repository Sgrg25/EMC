import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, CheckCircle, Info, X, Loader2, Cpu } from 'lucide-react';
import './AIToast.css';

const icons = {
    success: <CheckCircle size={20} />,
    error: <AlertTriangle size={20} />,
    info: <Info size={20} />,
    processing: <Loader2 size={20} />, // Will spin via CSS
    neural: <Cpu size={20} />
};

const AIToast = ({ id, message, type = 'info', duration = 4000, onClose }) => {
    useEffect(() => {
        if (duration > 0) {
            const timer = setTimeout(() => {
                onClose(id);
            }, duration);
            return () => clearTimeout(timer);
        }
    }, [id, duration, onClose]);

    return (
        <motion.div
            layout
            initial={{ x: 100, opacity: 0, scale: 0.9 }}
            animate={{ x: 0, opacity: 1, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className={`ai-toast ${type}`}
        >
            <div className="ai-toast-icon">
                {icons[type] || icons.info}
            </div>

            <div className="ai-toast-content">
                <div className="ai-toast-title">
                    <span>{type === 'neural' ? 'SYSTEM' : type}</span>
                    {type === 'processing' && <span style={{ fontSize: '0.7em', opacity: 0.7 }}>PROCESSING...</span>}
                </div>
                <div className="ai-toast-message glitch-effect">{message}</div>
            </div>

            <button className="ai-toast-close" onClick={() => onClose(id)}>
                <X size={16} />
            </button>
        </motion.div>
    );
};

export default AIToast;
