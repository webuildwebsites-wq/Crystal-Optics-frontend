import api, { handleServiceError } from './apiInstance';

export const getSystemConfigs = async () => {
    try {
        const response = await api.get('/api/system/config/all');
        return response.data;
    } catch (error) {
        throw handleServiceError(error, 'Failed to fetch system configurations');
    }
};

export const getSettings = async () => {
    try {
        const response = await api.get('/api/settings');
        return response.data;
    } catch (error) {
        throw handleServiceError(error, 'Failed to fetch settings');
    }
};

export const getOrderPriceEditAccess = async () => {
    try {
        const response = await api.get('/api/settings/order-price-access');
        return response.data;
    } catch (error) {
        throw handleServiceError(error, 'Failed to fetch order price edit access');
    }
};

export const getOrderPriceEditAccessOptions = async () => {
    try {
        const response = await api.get('/api/settings/order-price-access/options');
        return response.data;
    } catch (error) {
        throw handleServiceError(error, 'Failed to fetch order price edit access options');
    }
};

export const updateOrderPriceEditAccess = async (payload) => {
    try {
        const response = await api.put('/api/settings/order-price-access', payload);
        return response.data;
    } catch (error) {
        throw handleServiceError(error, 'Failed to update order price edit access');
    }
};
