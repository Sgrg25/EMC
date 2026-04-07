import React from 'react';
import PaymentView from '../components/PaymentView';
import { useLocation } from 'react-router-dom';

const OrganizerPaymentPage = () => {
    const location = useLocation();
    const { formData } = location.state || {};

    return <PaymentView formData={formData} />;
};

export default OrganizerPaymentPage;
