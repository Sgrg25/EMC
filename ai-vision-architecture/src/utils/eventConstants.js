export const EVENT_COVERS = [
    "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?q=80&w=2098&auto=format&fit=crop", // Wedding/Reception
    "https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=2070&auto=format&fit=crop", // Conf/Corporate
    "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?q=80&w=2070&auto=format&fit=crop", // Concert/Dark
    "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=2069&auto=format&fit=crop", // Celebration
    "https://images.unsplash.com/photo-1505373877841-8d43a716664d?q=80&w=2069&auto=format&fit=crop"  // Tech/Modern
];

export const getEventCover = (id) => {
    if (!id) return EVENT_COVERS[0];
    const index = (typeof id === 'number' ? id : id.toString().charCodeAt(0)) % EVENT_COVERS.length;
    return EVENT_COVERS[index];
};
