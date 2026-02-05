export const recognizeFace = async (imageBlob) => {
  try {
    const formData = new FormData();
    formData.append('file', imageBlob);

    const response = await fetch('http://localhost:8001/recognize', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Face recognition API error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Face recognition API error:", error);
    throw error;
  }
};
