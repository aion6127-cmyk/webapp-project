const fetch = require('node-fetch');
const fs = require('fs');

async function importGpx() {
  try {
    // Читаем GPX файл
    const gpxContent = fs.readFileSync('../../gpx-files/20230424Бег на улице (1).gpx', 'utf8');
    
    const payload = {
      gpxXml: gpxContent,
      userId: 'cmelwh0ib00005qp3owpbgjw7', // user_2 HP
      name: 'Павловский Посад маршрут',
      bufferWidthM: 50
    };

    console.log('🚀 Importing GPX for HP user...');
    
    const response = await fetch('http://localhost:3002/api/v1/routes/import-gpx', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const result = await response.json();
    console.log('✅ GPX imported successfully!');
    console.log(`📍 Route ID: ${result.id}`);
    console.log(`👤 Owner: ${result.ownerId}`);
    console.log(`📛 Name: ${result.name}`);
    console.log(`🎨 Buffer width: ${result.bufferWidthM}m`);
    console.log(`📐 Geometry type: ${result.geometry.type}`);
    
  } catch (error) {
    console.error('❌ Error importing GPX:', error.message);
  }
}

importGpx();








