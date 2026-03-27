/**
 * Event data service for the Event Management Company application
 * This module provides functions to fetch and manage event data
 */

// Sample events - in a real application, these would come from the database
const sampleEvents = [];

/**
 * Get all available events
 * @returns {Promise<Array>} Array of event objects
 */
export const getEvents = () => {
  return new Promise((resolve) => {
    // Simulate API call delay
    setTimeout(() => {
      resolve(sampleEvents);
    }, 300);
  });
};

/**
 * Get event by ID
 * @param {number} id Event ID
 * @returns {Promise<Object>} Event object
 */
export const getEventById = (id) => {
  return new Promise((resolve, reject) => {
    const event = sampleEvents.find(e => e.id === parseInt(id, 10));
    if (event) {
      resolve(event);
    } else {
      reject(new Error(`Event with ID ${id} not found`));
    }
  });
};

/**
 * Format event date for display
 * @param {string} dateString ISO date string
 * @returns {string} Formatted date
 */
export const formatEventDate = (dateString) => {
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  return new Date(dateString).toLocaleDateString(undefined, options);
};

export default {
  getEvents,
  getEventById,
  formatEventDate
};