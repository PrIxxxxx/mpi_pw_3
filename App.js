import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Button,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';

const OPENWEATHER_API_KEY = 'apikeyplace';

export default function App() {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const [location, setLocation] = useState(null);
  const [address, setAddress] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [error, setError] = useState('');

  const region = useMemo(() => {
    if (!location) return null;

    return {
      latitude: location.latitude,
      longitude: location.longitude,
      latitudeDelta: 0.02,
      longitudeDelta: 0.02,
    };
  }, [location]);

  useEffect(() => {
    getDeviceLocation();
  }, []);

  const getDeviceLocation = async () => {
    try {
      setLoading(true);
      setError('');

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission was denied.');
        Alert.alert('Permission required', 'Please allow location access to use this app.');
        return;
      }

      const currentPosition = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const coords = {
        latitude: currentPosition.coords.latitude,
        longitude: currentPosition.coords.longitude,
      };

      setLocation(coords);

      const reverseResult = await Location.reverseGeocodeAsync(coords);
      if (reverseResult.length > 0) {
        const place = reverseResult[0];
        setAddress(place);
      }
    } catch (err) {
      setError('Failed to get device location.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getWeather = async () => {
    if (!location) {
      Alert.alert('Location not ready', 'Please wait until your location is loaded.');
      return;
    }

    if (!OPENWEATHER_API_KEY || OPENWEATHER_API_KEY === 'api key') {
      Alert.alert('API key missing', 'Add your OpenWeather API key in OPENWEATHER_API_KEY.');
      return;
    }

    try {
      setWeatherLoading(true);
      setError('');

      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${location.latitude}&lon=${location.longitude}&appid=${OPENWEATHER_API_KEY}&units=metric`;
      const response = await fetch(url);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || 'Failed to fetch weather');
      }

      setWeather(data);
    } catch (err) {
      setError(err.message || 'Failed to fetch weather data.');
      console.error(err);
    } finally {
      setWeatherLoading(false);
    }
  };

  const placeName =
    address?.city ||
    address?.subregion ||
    address?.region ||
    address?.district ||
    'Unknown location';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.container, isLandscape && styles.containerLandscape]}>
        <View style={[styles.mapSection, isLandscape && styles.mapSectionLandscape]}>
          {region ? (
            <MapView style={styles.map} region={region} showsUserLocation>
              <Marker coordinate={region} title="Your location" description={placeName} />
            </MapView>
          ) : (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" />
              <Text style={styles.loadingText}>Loading map...</Text>
            </View>
          )}
        </View>

        <ScrollView contentContainerStyle={[styles.infoSection, isLandscape && styles.infoSectionLandscape]}>
          <View style={styles.buttonWrap}>
            <Button title="Show weather" onPress={getWeather} />
          </View>

          {loading && (
            <View style={styles.statusRow}>
              <ActivityIndicator />
              <Text style={styles.statusText}>Getting current location...</Text>
            </View>
          )}

          {!!error && <Text style={styles.errorText}>{error}</Text>}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Location</Text>
            <Text style={styles.line}>Place: {placeName}</Text>
            <Text style={styles.line}>Latitude: {location?.latitude?.toFixed(6) || '-'}</Text>
            <Text style={styles.line}>Longitude: {location?.longitude?.toFixed(6) || '-'}</Text>
          </View>

          {weatherLoading && (
            <View style={styles.statusRow}>
              <ActivityIndicator />
              <Text style={styles.statusText}>Fetching weather...</Text>
            </View>
          )}

          {weather && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Weather</Text>
              <Text style={styles.line}>Place: {weather.name || placeName}</Text>
              <Text style={styles.line}>Latitude: {weather.coord?.lat ?? '-'}</Text>
              <Text style={styles.line}>Longitude: {weather.coord?.lon ?? '-'}</Text>
              <Text style={styles.line}>Temp: {weather.main?.temp ?? '-'} °C</Text>
              <Text style={styles.line}>Pressure: {weather.main?.pressure ?? '-'}</Text>
              <Text style={styles.line}>Humidity: {weather.main?.humidity ?? '-'}</Text>
              <Text style={styles.line}>
                Description: {weather.weather?.[0]?.description || '-'}
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  container: {
    flex: 1,
    flexDirection: 'column',
  },
  containerLandscape: {
    flexDirection: 'row',
  },
  mapSection: {
    flex: 1.1,
    minHeight: 280,
  },
  mapSectionLandscape: {
    minHeight: '100%',
  },
  map: {
    flex: 1,
  },
  infoSection: {
    padding: 16,
    gap: 12,
  },
  infoSectionLandscape: {
    width: 360,
  },
  buttonWrap: {
    marginBottom: 4,
  },
  loadingBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#e5e7eb',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  statusText: {
    fontSize: 15,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 14,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
  },
  line: {
    fontSize: 16,
    marginBottom: 6,
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 15,
  },
});
