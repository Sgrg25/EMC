/**
 * API Service Layer for Event Photography System
 * Connects frontend to split backend APIs:
 *   - General API (port 3001) via /api proxy
 *   - AI Processing API (port 5001) via /ai-api proxy
 */

export const API_BASE = 'https://api.digitalnexusai.com';
const AI_API_BASE = 'https://aiapi.digitalnexusai.com';

// Helper function for API calls
async function apiCall(endpoint, options = {}, base = API_BASE) {
    const url = `${base}${endpoint}`;
    const config = {
        ...options,
        headers: {
            ...options.headers,
        },
    };

    // Don't set Content-Type for FormData (browser sets it automatically with boundary)
    if (!(options.body instanceof FormData)) {
        config.headers['Content-Type'] = 'application/json';
    }

    // Prevent caching for API calls
    config.cache = 'no-store';

    try {
        const response = await fetch(url, config);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            // FastAPI puts error details in 'detail' field, standard APIs often use 'message'
            let errorMessage = errorData.detail || errorData.message || `API Error: ${response.status}`;
            if (typeof errorMessage === 'object') {
                errorMessage = JSON.stringify(errorMessage);
            }
            throw new Error(errorMessage);
        }

        return await response.json();
    } catch (error) {
        console.error(`API call failed: ${url}`, error);
        throw error;
    }
}

// ==========================================
// EVENT APIs
// ==========================================

export const eventAPI = {
    /**
     * Create a new event
     */
    create: async (eventData) => {
        // Get the logged-in user's ID from localStorage
        const userStr = localStorage.getItem('organizer_user');
        if (!userStr) {
            throw new Error('User not authenticated. Please log in to create an event.');
        }

        let userId;
        try {
            const user = JSON.parse(userStr);
            userId = user.id;
            if (!userId) {
                throw new Error('User ID not found in session data.');
            }
        } catch (error) {
            throw new Error('Invalid user session. Please log in again.');
        }

        const formData = new FormData();
        formData.append('name', eventData.name || '');
        formData.append('date', eventData.date || '');
        formData.append('location', eventData.facility || eventData.location || '');
        formData.append('time', eventData.time || '');
        formData.append('admin_id', userId.toString()); // Use actual logged-in user ID
        formData.append('description', `${eventData.type || 'Event'} - Contact: ${eventData.owner_name || ''} (${eventData.owner_email || ''})`);
        formData.append('photography_service', eventData.photography_service ? 'true' : 'false');
        formData.append('data_retention', eventData.data_retention || '3');
        formData.append('photographer_id', eventData.photographer_id || '');
        formData.append('photographer_ids', eventData.photographer_ids || '[]');
        formData.append('event_type', eventData.type || 'corporate');
        formData.append('owner_email', eventData.owner_email || '');
        formData.append('event_size', eventData.eventSize || '1-300');

        // Pass the current origin to generate correct QR links
        formData.append('registration_url_base', window.location.origin);

        // Transaction/Billing details
        if (eventData.billing_email) formData.append('billing_email', eventData.billing_email);
        if (eventData.billing_name) formData.append('billing_name', eventData.billing_name || '');
        if (eventData.street_address) formData.append('street_address', eventData.street_address || '');
        if (eventData.city) formData.append('city', eventData.city || '');
        if (eventData.state) formData.append('state', eventData.state || '');
        if (eventData.pincode) formData.append('pincode', eventData.pincode || '');
        if (eventData.amount) formData.append('amount', eventData.amount.toString() || '0');
        if (eventData.owner_name) formData.append('owner_name', eventData.owner_name || '');
        if (eventData.owner_phone) formData.append('owner_phone', eventData.owner_phone || '');

        return apiCall('/events/create', {
            method: 'POST',
            body: formData,
        });
    },

    /**
     * Get all events
     */
    getAll: async () => {
        return apiCall('/events/');
    },

    /**
     * Get event by ID
     */
    getById: async (eventId) => {
        return apiCall(`/events/${eventId}`);
    },

    /**
     * Delete an event
     */
    delete: async (eventId) => {
        return apiCall(`/events/${eventId}`, {
            method: 'DELETE',
        });
    },
};

// ==========================================
// ATTENDEE APIs
// ==========================================

export const attendeeAPI = {
    /**
     * Register an attendee with selfie (calls AI API for face processing)
     */
    register: async (attendeeData, selfieBlob) => {
        const formData = new FormData();
        formData.append('event_id', attendeeData.eventId);
        formData.append('name', attendeeData.fullName);
        formData.append('email', attendeeData.email);
        formData.append('phone', attendeeData.phone || '');

        if (selfieBlob) {
            formData.append('selfie', selfieBlob, 'selfie.jpg');
        }

        // Registration now uses General API (port 3001) instead of AI API
        return apiCall('/attendees/register-face', {
            method: 'POST',
            body: formData,
        }, API_BASE);
    },

    /**
     * Get all attendees for an event
     */
    getByEvent: async (eventId) => {
        return apiCall(`/attendees/by-event/${eventId}`);
    },

    /**
     * Get attendee details
     */
    getDetails: async (attendeeId) => {
        return apiCall(`/attendees/${attendeeId}`);
    },

    /**
     * Get attendee's matched photos
     */
    getPhotos: async (attendeeId, eventId) => {
        const params = eventId ? `?event_id=${eventId}` : '';
        return apiCall(`/attendees/${attendeeId}/photos${params}`);
    },

    /**
     * Download all photos for an attendee as a ZIP file
     * @param {string} attendeeId - Attendee ID
     * @param {string} eventId - Event ID
     * @returns {Promise<{success: boolean, download_url: string, total_photos: number, message: string}>}
     */
    downloadPhotos: async (attendeeId, eventId) => {
        const formData = new FormData();
        formData.append('attendee_id', attendeeId);
        formData.append('event_id', eventId);
        return apiCall('/attendees/photos/download-zip', {
            method: 'POST',
            body: formData,
        });
    },

    /**
     * Upload photos for an attendee
     */
    uploadPhotos: async (attendeeId, eventId, files, onProgress) => {
        const formData = new FormData();
        if (eventId) {
            formData.append('event_id', eventId);
        }

        if (files) {
            Array.from(files).forEach((file) => {
                formData.append('files', file);
            });
        }

        // Use XMLHttpRequest for progress tracking
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();

            xhr.upload.addEventListener('progress', (e) => {
                if (e.lengthComputable && onProgress) {
                    const percent = Math.round((e.loaded / e.total) * 100);
                    onProgress(percent);
                }
            });

            xhr.addEventListener('load', () => {
                if (xhr.status >= 200 && xhr.status < 300) {
                    resolve(JSON.parse(xhr.responseText));
                } else {
                    reject(new Error(`Upload failed: ${xhr.status}`));
                }
            });

            xhr.addEventListener('error', () => {
                reject(new Error('Upload failed'));
            });

            xhr.open('POST', `${API_BASE}/attendees/${attendeeId}/upload`);
            xhr.send(formData);
        });
    },
};

// ==========================================
// PHOTO UPLOAD APIs
// ==========================================

export const photoAPI = {
    /**
     * Upload photos for an event
     */
    uploadFolder: async (files, folderName, eventId, photographerId, onProgress) => {
        const formData = new FormData();
        formData.append('folder_name', folderName);
        formData.append('event_id', eventId);
        formData.append('photographer_id', photographerId);

        if (files) {
            Array.from(files).forEach((file) => {
                formData.append('files', file);
            });
        }

        // Use XMLHttpRequest for progress tracking
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();

            xhr.upload.addEventListener('progress', (e) => {
                if (e.lengthComputable && onProgress) {
                    const percent = Math.round((e.loaded / e.total) * 100);
                    onProgress(percent);
                }
            });

            xhr.addEventListener('load', () => {
                if (xhr.status >= 200 && xhr.status < 300) {
                    resolve(JSON.parse(xhr.responseText));
                } else {
                    reject(new Error(`Upload failed: ${xhr.status}`));
                }
            });

            xhr.addEventListener('error', () => {
                reject(new Error('Upload failed'));
            });

            xhr.open('POST', `${API_BASE}/photos/upload-folder`);
            xhr.send(formData);
        });
    },

    /**
     * Get folders for an event
     */
    getFolders: async (eventId) => {
        return apiCall(`/photos/folders?event_id=${eventId}`);
    },

    /**
     * Get photos in a folder
     */
    getFolderPhotos: async (folderId, eventId, folderName) => {
        return apiCall(`/photos/folders/${folderName}/photos?event_id=${eventId}`);
    },

    /**
     * Delete a folder and its photos
     */
    deleteFolder: async (folderName, eventId) => {
        return apiCall(`/photos/folders/${folderName}?event_id=${eventId}`, {
            method: 'DELETE',
        });
    },

    /**
     * Get upload history for an event
     */
    getUploadHistory: async (eventId) => {
        return apiCall(`/events/${eventId}/uploads`);
    },
};

// ==========================================
// TRAINING / CLUSTERING APIs
// ==========================================

export const trainingAPI = {
    /**
     * Start face detection and clustering training
     */
    startTraining: async (eventId, adminId) => {
        const formData = new FormData();
        formData.append('event_id', eventId);
        formData.append('admin_id', adminId && adminId !== "undefined" ? adminId : "1");

        // Training uses our backend General API logic to push to Lambda & SQS
        return apiCall('/clustering/start', {
            method: 'POST',
            body: formData,
        });
    },

    /**
     * Get training metrics (from General API)
     */
    getMetrics: async (eventId) => {
        const url = eventId ? `/clustering/metrics?event_id=${eventId}` : '/clustering/metrics';
        return apiCall(url);
    },

    /**
     * Get active training jobs (from General API)
     */
    getActiveJobs: async () => {
        return apiCall('/clustering/active');
    },
};

// ==========================================
// CLUSTER APIs
// ==========================================

export const clusterAPI = {
    /**
     * Get all clusters for an event
     */
    getClusters: async (eventId) => {
        return apiCall(`/clustering/clusters/${eventId}`);
    },

    /**
     * Get faces in a cluster
     */
    getClusterFaces: async (clusterId, limit = 100, offset = 0) => {
        return apiCall(`/clustering/clusters/${clusterId}/faces?limit=${limit}&offset=${offset}`);
    },

    /**
     * Update cluster name
     */
    updateName: async (clusterId, name) => {
        const formData = new FormData();
        formData.append('name', name);

        return apiCall('/clustering/clusters/rename', {
            method: 'PUT',
            body: formData,
        });
    },
};

// ==========================================
// DASHBOARD APIs
// ==========================================

export const dashboardAPI = {
    /**
     * Get dashboard statistics
     */
    getStats: async (eventId) => {
        const [metricsRes, eventsRes] = await Promise.all([
            trainingAPI.getMetrics(eventId).catch(() => null),
            eventAPI.getAll().catch(() => []),
        ]);

        return {
            metrics: metricsRes,
            events: eventsRes,
        };
    },
};

// ==========================================
// ORGANIZER APIs
// ==========================================

export const organizerAPI = {
    register: async (data) => {
        const formData = new FormData();
        formData.append('name', data.name);
        formData.append('organization', data.organization);
        formData.append('email', data.email);
        formData.append('password', data.password);
        if (data.role) {
            formData.append('role', data.role);
        }

        return apiCall('/auth/register', {
            method: 'POST',
            body: formData,
        });
    },

    login: async (data) => {
        const formData = new FormData();
        formData.append('email', data.email);
        formData.append('password', data.password);

        return apiCall('/auth/login', {
            method: 'POST',
            body: formData,
        });
    },

    getEvents: async (userId) => {
        return apiCall(`/organizer/events/${userId}`);
    },

    getAllOrganizers: async () => {
        return apiCall(`/organizer/all`);
    },

    updateEventStatus: async (eventId, status) => {
        const formData = new FormData();
        formData.append('status', status);
        return apiCall(`/events/${eventId}/status`, {
            method: 'PUT',
            body: formData
        });
    },

    getPhotographers: async () => {
        return apiCall(`/organizer/photographers`);
    },

    getPhotographersByEvent: async (eventId) => {
        return apiCall(`/organizer/photographers/${eventId}`);
    },

    assignPhotographerToEvent: async (eventId, photographerId) => {
        const formData = new FormData();
        formData.append('photographer_id', photographerId);
        return apiCall(`/organizer/photographers/${eventId}/assign`, {
            method: 'POST',
            body: formData,
        });
    },

    removePhotographerFromEvent: async (eventId, photographerId) => {
        return apiCall(`/organizer/photographers/${eventId}/remove/${photographerId}`, {
            method: 'DELETE',
        });
    },

    deletePhotographer: async (photographerId) => {
        return apiCall(`/organizer/photographers/${photographerId}`, {
            method: 'DELETE',
        });
    },

    createPhotographer: async (data) => {
        const formData = new FormData();
        formData.append('name', data.name);
        formData.append('organization', data.organization || 'Freelance');
        formData.append('email', data.email);
        formData.append('password', data.password);
        formData.append('role', 'photographer');

        return apiCall('/auth/register', {
            method: 'POST',
            body: formData,
        });
    }
};

export const photographerAPI = {
    login: async (data) => {
        const formData = new FormData();
        formData.append('email', data.email); // Can be email or username
        formData.append('password', data.password);

        return apiCall('/auth/login', {
            method: 'POST',
            body: formData,
        });
    },

    getAssignedEvents: async (userId) => {
        return apiCall(`/photographer/events/${userId}`);
    },
};

// Export base URLs
export const S3_UPLOADS_URL = `https://photo-cluster-frontend.s3.ap-south-1.amazonaws.com`;
export const CLOUDFRONT_URL = `https://dn1aj8426jdep.cloudfront.net`;
export const UPLOADS_URL = S3_UPLOADS_URL;

// ==========================================
// AUTH APIs (OTP)
// ==========================================

export const authAPI = {
    sendOtp: async (email, eventId) => {
        const formData = new FormData();
        formData.append('email', email);
        formData.append('event_id', eventId);
        return apiCall('/auth/send-otp', {
            method: 'POST',
            body: formData
        });
    },

    verifyOtp: async (email, otp) => {
        const formData = new FormData();
        formData.append('email', email);
        formData.append('otp', otp);
        return apiCall('/auth/verify-otp', {
            method: 'POST',
            body: formData
        });
    },

    verifyAttendee: async (email, eventId) => {
        const formData = new FormData();
        formData.append('email', email);
        if (eventId) {
            formData.append('event_id', eventId);
        }
        return apiCall('/auth/verify-attendee', {
            method: 'POST',
            body: formData
        });
    },

    sendInvitations: async (emails, eventId) => {
        const formData = new FormData();
        formData.append('emails', emails);
        formData.append('event_id', eventId);
        return apiCall('/auth/send-invitations', {
            method: 'POST',
            body: formData
        });
    }
};

export const API_BASE_URL = API_BASE;

// ==========================================
// SYSTEM APIs
// ==========================================

export const systemAPI = {
    checkApiStatus: async () => {
        try {
            const response = await fetch(`${API_BASE}/`, {
                method: 'GET',
                signal: AbortSignal.timeout(3000)
            });
            return response.ok;
        } catch (error) {
            console.warn("API health check failed:", error);
            return false;
        }
    },

    recognizeFace: async (imageBlob) => {
        const formData = new FormData();
        formData.append('file', imageBlob);

        return apiCall('/attendees/recognize', {
            method: 'POST',
            body: formData,
        });
    }
};

// ==========================================
// TRANSACTION APIs
// ==========================================

export const transactionAPI = {
    /**
     * Get all transactions
     */
    getAll: async () => {
        return apiCall('/events/transactions/all');
    },
};

export default {
    system: systemAPI,
    event: eventAPI,
    attendee: attendeeAPI,
    photo: photoAPI,
    training: trainingAPI,
    cluster: clusterAPI,
    dashboard: dashboardAPI,
    organizer: organizerAPI,
    photographer: photographerAPI,
    auth: authAPI,
    transaction: transactionAPI,
    UPLOADS_URL,
};
