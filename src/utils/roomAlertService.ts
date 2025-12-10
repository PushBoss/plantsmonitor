import { RoomAlertData, RoomAlertResponse } from '@/types';

/**
 * Room Alert API Service
 * 
 * This service connects to your Room Alert device to fetch real-time
 * temperature and humidity data for your gardens.
 * 
 * Setup Instructions:
 * 1. Log into your Room Alert account at https://www.avtech.com
 * 2. Find your device ID in the device settings
 * 3. Generate an API key if required (depends on your Room Alert model)
 * 4. Create a .env file with your credentials
 */

const ROOM_ALERT_BASE_URL = import.meta.env.VITE_ROOM_ALERT_BASE_URL || 'https://avtech.com/api/v1';
const ROOM_ALERT_API_KEY = import.meta.env.VITE_ROOM_ALERT_API_KEY;

export class RoomAlertService {
  /**
   * Fetch current sensor data from Room Alert device
   * @param deviceId - Your Room Alert device ID
   * @param sensorName - Optional: specific sensor name to filter
   */
  static async fetchSensorData(
    deviceId: string, 
    sensorName?: string
  ): Promise<RoomAlertData | null> {
    try {
      // For Room Alert devices, the API endpoint varies by model
      // This is a generic example - adjust based on your specific device
      const url = `${ROOM_ALERT_BASE_URL}/devices/${deviceId}/sensors`;
      
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };

      // Add API key if configured
      if (ROOM_ALERT_API_KEY) {
        headers['Authorization'] = `Bearer ${ROOM_ALERT_API_KEY}`;
      }

      const response = await fetch(url, { headers });
      
      if (!response.ok) {
        throw new Error(`Room Alert API error: ${response.status} ${response.statusText}`);
      }

      const data: RoomAlertResponse = await response.json();
      
      // Parse sensor data to extract temperature and humidity
      const tempSensor = data.sensor_data.find(s => 
        s.name.toLowerCase().includes('temp') || s.unit === '°F' || s.unit === '°C'
      );
      
      const humiditySensor = data.sensor_data.find(s => 
        s.name.toLowerCase().includes('humidity') || s.unit === '%'
      );

      if (!tempSensor || !humiditySensor) {
        console.error('Temperature or humidity sensor not found in Room Alert data');
        return null;
      }

      return {
        temperature: tempSensor.value,
        humidity: humiditySensor.value,
        timestamp: new Date(data.timestamp),
        deviceId: deviceId,
        sensorName: sensorName || data.device_name
      };
    } catch (error) {
      console.error('Error fetching Room Alert data:', error);
      return null;
    }
  }

  /**
   * Simulated data for development/testing
   * Remove this method when connecting to real Room Alert device
   */
  static async fetchMockSensorData(
    deviceId: string, 
    sensorName?: string
  ): Promise<RoomAlertData> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Generate realistic fluctuating values
    const baseTemp = 72;
    const baseHumidity = 60;
    const tempVariation = (Math.random() - 0.5) * 4;
    const humidityVariation = (Math.random() - 0.5) * 10;

    return {
      temperature: Math.round((baseTemp + tempVariation) * 10) / 10,
      humidity: Math.round((baseHumidity + humidityVariation) * 10) / 10,
      timestamp: new Date(),
      deviceId: deviceId,
      sensorName: sensorName || 'Room Alert Sensor'
    };
  }

  /**
   * Start polling for sensor data at regular intervals
   * @param deviceId - Your Room Alert device ID
   * @param sensorName - Optional: specific sensor name
   * @param callback - Function to call with updated data
   * @param intervalMs - Polling interval in milliseconds (default: 30 seconds)
   * @returns Function to stop polling
   */
  static startPolling(
    deviceId: string,
    sensorName: string | undefined,
    callback: (data: RoomAlertData | null) => void,
    intervalMs: number = 30000
  ): () => void {
    const useMockData = import.meta.env.VITE_USE_MOCK_ROOM_ALERT === 'true';
    
    // Initial fetch
    const fetchData = async () => {
      const data = useMockData 
        ? await this.fetchMockSensorData(deviceId, sensorName)
        : await this.fetchSensorData(deviceId, sensorName);
      callback(data);
    };

    fetchData();

    // Set up polling interval
    const intervalId = setInterval(fetchData, intervalMs);

    // Return cleanup function
    return () => clearInterval(intervalId);
  }
}
