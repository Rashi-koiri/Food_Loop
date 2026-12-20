import { useEffect, useState } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import PublicLayout from '../../layouts/PublicLayout';
import DemoBanner from '../../components/common/DemoBanner';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import DonationCard from '../../components/donation/DonationCard';
import DonationDetailModal from '../../components/donation/DonationDetailModal';
import FoodLoopMap from '../../components/map/FoodLoopMap';
import MapSearchBar from '../../components/map/MapSearchBar';
import MapFilters from '../../components/map/MapFilters';
import MapLegend from '../../components/map/MapLegend';
import DonationMapCard from '../../components/map/DonationMapCard';
import RouteInformation from '../../components/map/RouteInformation';
import { claimDonation, fetchDonations } from '../../services/donationService';
import { fetchPickupRoute } from '../../services/mapService';
import { useGeolocation } from '../../hooks/useGeolocation';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { isValidCoords, WEST_BENGAL_DEFAULT_CENTER } from '../../utils/mapUtils';

const DEFAULT_FILTERS = {
  search: '',
  category: 'all',
  maxDistance: '',
  minQuantity: '',
  dietaryType: 'all',
  deadlineHours: '',
  availableOnly: true,
  status: 'all',
};

export default function FoodDiscovery({ insideDashboard = false }) {
  const { user, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const { coords: gpsCoords, status: geoStatus, error: geoError, requestLocation } = useGeolocation();

  const initialCenter = isValidCoords(user?.coordinates)
    ? user.coordinates
    : WEST_BENGAL_DEFAULT_CENTER;

  const [mapCenter, setMapCenter] = useState(initialCenter);
  const [mapZoom, setMapZoom] = useState(12);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [modalDonation, setModalDonation] = useState(null);
  const [claimingId, setClaimingId] = useState(null);
  const [route, setRoute] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);

  const referenceCoords = gpsCoords || mapCenter;

  useEffect(() => {
    if (isValidCoords(gpsCoords)) {
      setMapCenter(gpsCoords);
      setMapZoom(13);
    }
  }, [gpsCoords]);

  const load = async (activeFilters = filters) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchDonations({ ...activeFilters, referenceCoords });
      setDonations(res.data);
    } catch (err) {
      setError(err.message || 'Unable to load donations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    filters.search,
    filters.category,
    filters.maxDistance,
    filters.minQuantity,
    filters.dietaryType,
    filters.deadlineHours,
    filters.availableOnly,
    filters.status,
    referenceCoords[0],
    referenceCoords[1],
  ]);

  const handleSelectMarker = (donation) => {
    setSelected(donation);
    setRoute(null);
    if (isValidCoords(donation.coordinates)) {
      setMapCenter(donation.coordinates);
      setMapZoom(14);
    }
  };

  const handleShowRoute = async (donation) => {
    setRouteLoading(true);
    const res = await fetchPickupRoute(referenceCoords, donation.coordinates);
    setRoute(res);
    setRouteLoading(false);
  };

  const handleClaim = async (donation) => {
    if (donation.status !== 'available') {
      addToast('This donation is no longer available.', 'error');
      return;
    }
    setClaimingId(donation.id);
    try {
      const res = await claimDonation(donation.id, user);
      setDonations((prev) => prev.map((d) => (d.id === donation.id ? res.data : d)));
      setSelected((prev) => (prev?.id === donation.id ? res.data : prev));
      setModalDonation((prev) => (prev?.id === donation.id ? res.data : prev));
      addToast(`Requested "${donation.foodName}" in demo mode.`, 'success');
      handleShowRoute(res.data);
    } catch (err) {
      addToast(err.message || 'Unable to claim donation.', 'error');
    } finally {
      setClaimingId(null);
    }
  };

  const content = (
    <div className="space-y-5">
      <DemoBanner
        compact
        message="Sample surplus food listings in West Bengal, India. Distances are calculated from your selected or default Kolkata center."
      />

      <MapSearchBar
        onSelectLocation={(loc) => {
          setMapCenter(loc.coordinates);
          setMapZoom(13);
        }}
        onUseCurrentLocation={requestLocation}
        geoStatus={geoStatus}
        geoError={geoError}
      />

      <MapFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <MapLegend showNgos={false} showRoute={Boolean(route)} />
        <p className="text-xs font-semibold text-[#103B2B]">
          {donations.length} matching donation{donations.length === 1 ? '' : 's'}
        </p>
      </div>

      {loading ? (
        <Loader label="Searching nearby donations..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => load(filters)} />
      ) : donations.length === 0 ? (
        <EmptyState
          title="No donations match your filters"
          description="Try increasing your distance radius or resetting filters to see available surplus food."
          actionLabel="Reset Filters"
          onAction={() => setFilters(DEFAULT_FILTERS)}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Cards */}
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-6 lg:grid-cols-1 xl:grid-cols-2">
            {donations.map((donation) => (
              <DonationCard
                key={donation.id}
                donation={donation}
                showClaimButton
                claimingId={claimingId}
                onClaim={handleClaim}
                onViewDetails={setModalDonation}
              />
            ))}
          </div>

          {/* Right Column: Interactive Map + Selected Marker Info */}
          <div className="lg:col-span-6 lg:sticky lg:top-20 lg:self-start space-y-4">
            <FoodLoopMap
              donations={donations}
              center={mapCenter}
              zoom={mapZoom}
              userLocation={gpsCoords}
              selectedDonationId={selected?.id}
              onSelectDonation={handleSelectMarker}
              routePolyline={route?.polyline}
              routeOrigin={route ? referenceCoords : null}
              routeDestination={route ? selected?.coordinates : null}
              heightClass="h-[380px] lg:h-[460px]"
            />

            {selected && (
              <DonationMapCard
                donation={selected}
                onViewDetails={setModalDonation}
                onRequestDonation={handleClaim}
                onShowRoute={handleShowRoute}
                requesting={claimingId === selected.id}
              />
            )}

            {route && selected && (
              <RouteInformation
                route={route}
                loading={routeLoading}
                originLabel={user?.organizationName || 'Your Location / Default Center'}
                originCoords={referenceCoords}
                destLabel={selected.pickupAddress}
                destCoords={selected.coordinates}
              />
            )}
          </div>
        </div>
      )}

      <DonationDetailModal
        donation={modalDonation}
        isOpen={Boolean(modalDonation)}
        onClose={() => setModalDonation(null)}
        showClaimAction
        claiming={claimingId === modalDonation?.id}
        onClaim={handleClaim}
      />
    </div>
  );

  if (insideDashboard || isAuthenticated) {
    return (
      <DashboardLayout
        role={user?.role === 'donor' ? 'donor' : user?.role === 'admin' ? 'admin' : 'ngo'}
        title="Discover Food"
        breadcrumbs={[{ label: 'NGO Portal', to: '/ngo/dashboard' }, { label: 'Discover Food' }]}
      >
        {content}
      </DashboardLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold text-[#103B2B]">Discover Surplus Food</h1>
          <p className="mt-1 text-sm text-[#5A675E]">
            Explore sample food donations across West Bengal using the interactive OpenStreetMap view.
          </p>
        </div>
        {content}
      </div>
    </PublicLayout>
  );
}
