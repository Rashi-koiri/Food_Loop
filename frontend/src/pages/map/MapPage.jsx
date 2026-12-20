import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, MapPin, Phone, ShieldCheck } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DemoBanner from '../../components/common/DemoBanner';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import DonationCard from '../../components/donation/DonationCard';
import DonationDetailModal from '../../components/donation/DonationDetailModal';
import FoodLoopMap from '../../components/map/FoodLoopMap';
import MapSearchBar from '../../components/map/MapSearchBar';
import MapFilters from '../../components/map/MapFilters';
import MapLegend from '../../components/map/MapLegend';
import MapViewToggle from '../../components/map/MapViewToggle';
import DonationMapCard from '../../components/map/DonationMapCard';
import RouteInformation from '../../components/map/RouteInformation';
import { claimDonation, fetchDonations } from '../../services/donationService';
import { fetchNearbyNgos } from '../../services/ngoService';
import { fetchPickupRoute } from '../../services/mapService';
import { useGeolocation } from '../../hooks/useGeolocation';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import {
  formatDistance,
  isValidCoords,
  WEST_BENGAL_DEFAULT_CENTER,
} from '../../utils/mapUtils';

const DEFAULT_FILTERS = {
  category: 'all',
  maxDistance: '',
  minQuantity: '',
  deadlineHours: '',
  dietaryType: 'all',
  availableOnly: false,
  status: 'all',
};

export default function MapPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const { coords: gpsCoords, status: geoStatus, error: geoError, requestLocation } = useGeolocation();

  const initialCenter = isValidCoords(user?.coordinates)
    ? user.coordinates
    : WEST_BENGAL_DEFAULT_CENTER;

  const [mapCenter, setMapCenter] = useState(initialCenter);
  const [mapZoom, setMapZoom] = useState(12);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [viewMode, setViewMode] = useState('split');
  const [donations, setDonations] = useState([]);
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedDonation, setSelectedDonation] = useState(null);
  const [selectedNgo, setSelectedNgo] = useState(null);
  const [modalDonation, setModalDonation] = useState(null);
  const [claimingId, setClaimingId] = useState(null);

  const [route, setRoute] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(true);

  const referenceCoords = gpsCoords || mapCenter;

  useEffect(() => {
    if (isValidCoords(gpsCoords)) {
      setMapCenter(gpsCoords);
      setMapZoom(13);
      addToast('Centered map on your current location.', 'info');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gpsCoords]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [donRes, ngoRes] = await Promise.all([
        fetchDonations({ ...filters, referenceCoords }),
        fetchNearbyNgos(referenceCoords),
      ]);
      setDonations(donRes.data);
      setNgos(ngoRes.data);
    } catch (err) {
      setError(err.message || 'Unable to load map data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    filters.category,
    filters.maxDistance,
    filters.minQuantity,
    filters.deadlineHours,
    filters.dietaryType,
    filters.availableOnly,
    referenceCoords[0],
    referenceCoords[1],
  ]);

  const handleSelectLocation = (loc) => {
    if (!isValidCoords(loc?.coordinates)) return;
    setMapCenter(loc.coordinates);
    setMapZoom(14);
  };

  const handleSelectDonation = (don) => {
    setSelectedDonation(don);
    setSelectedNgo(null);
    setRoute(null);
    setMobileSheetOpen(true);
    if (isValidCoords(don.coordinates)) {
      setMapCenter(don.coordinates);
      setMapZoom(14);
    }
  };

  const handleSelectNgo = (ngo) => {
    setSelectedNgo(ngo);
    setSelectedDonation(null);
    setRoute(null);
    setMobileSheetOpen(true);
    if (isValidCoords(ngo.coordinates)) {
      setMapCenter(ngo.coordinates);
      setMapZoom(14);
    }
  };

  const handleShowRoute = async (donation) => {
    const origin =
      donation.claimedBy?.coordinates ||
      (isValidCoords(user?.coordinates) ? user.coordinates : referenceCoords);
    setRouteLoading(true);
    const res = await fetchPickupRoute(origin, donation.coordinates);
    setRoute(res);
    setRouteLoading(false);
  };

  const handleRequestDonation = async (donation) => {
    setClaimingId(donation.id);
    try {
      const res = await claimDonation(donation.id, user);
      setDonations((prev) => prev.map((d) => (d.id === donation.id ? res.data : d)));
      setSelectedDonation(res.data);
      addToast(`Requested "${donation.foodName}" in demo mode.`, 'success');
      handleShowRoute(res.data);
    } catch (err) {
      addToast(err.message || 'Unable to request donation.', 'error');
    } finally {
      setClaimingId(null);
    }
  };

  const sidePanelContent = (
    <div className="space-y-4">
      {selectedDonation ? (
        <>
          <DonationMapCard
            donation={selectedDonation}
            onViewDetails={setModalDonation}
            onRequestDonation={handleRequestDonation}
            onShowRoute={handleShowRoute}
            requesting={claimingId === selectedDonation.id}
            canRequest={user?.role !== 'donor'}
          />
          {route && (
            <RouteInformation
              route={route}
              loading={routeLoading}
              originLabel={user?.organizationName || 'Your Reference Point'}
              originCoords={
                selectedDonation.claimedBy?.coordinates ||
                (isValidCoords(user?.coordinates) ? user.coordinates : referenceCoords)
              }
              destLabel={selectedDonation.pickupAddress}
              destCoords={selectedDonation.coordinates}
            />
          )}
        </>
      ) : selectedNgo ? (
        <div className="fl-card p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#2E7650]">
                NGO Partner (Sample)
              </p>
              <h3 className="text-base font-extrabold text-[#103B2B]">
                {selectedNgo.organizationName || selectedNgo.name}
              </h3>
            </div>
            <StatusBadge status={selectedNgo.verified ? 'verified' : 'pending_verification'} />
          </div>
          <div className="space-y-1.5 rounded-xl bg-[#F4F6F1] p-3.5 text-xs text-[#4E5C53]">
            <p className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-[#2E7650]" />
              <span>{selectedNgo.address}</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-[#2E7650]" />
              <span>{selectedNgo.phone}</span>
            </p>
            <p className="flex items-center gap-2 font-semibold text-[#164B35]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>
                Approx. distance: {formatDistance(selectedNgo.distanceKm)} · Capacity ~
                {selectedNgo.capacityKg || 100} kg
              </span>
            </p>
          </div>
        </div>
      ) : (
        <div className="fl-card p-5 text-center space-y-2">
          <p className="text-sm font-bold text-[#103B2B]">Select a map marker</p>
          <p className="text-xs text-[#5A675E]">
            Click any Food Donation (F) or NGO Partner (N) pin on the map to view details,
            distances, and estimated pickup routes.
          </p>
        </div>
      )}
    </div>
  );

  return (
    <DashboardLayout
      role={user?.role === 'ngo' ? 'ngo' : user?.role === 'admin' ? 'admin' : 'donor'}
      title="FoodLoop Redistribution Map"
      breadcrumbs={[{ label: 'Live Map', to: '/map' }, { label: 'West Bengal (Demo)' }]}
      actions={<MapViewToggle value={viewMode} onChange={setViewMode} />}
    >
      <div className="space-y-4">
        <DemoBanner
          compact
          message="Sample food donations and NGO locations in West Bengal, India. Default center is Kolkata unless you share your GPS location or search another area."
        />

        <MapSearchBar
          onSelectLocation={handleSelectLocation}
          onUseCurrentLocation={requestLocation}
          geoStatus={geoStatus}
          geoError={geoError}
        />

        <MapFilters
          filters={filters}
          onChange={setFilters}
          onReset={() => setFilters(DEFAULT_FILTERS)}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <MapLegend showNgos showRoute={Boolean(route)} />
          <p className="text-xs font-semibold text-[#103B2B]">
            {donations.length} donation{donations.length === 1 ? '' : 's'} · {ngos.length} sample NGOs
          </p>
        </div>

        {loading ? (
          <Loader label="Loading West Bengal map data..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : viewMode === 'list' ? (
          donations.length === 0 ? (
            <EmptyState
              title="No donations match your filters"
              description="Reset your radius or category filters to explore nearby listings."
              actionLabel="Reset Filters"
              onAction={() => setFilters(DEFAULT_FILTERS)}
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {donations.map((d) => (
                <DonationCard
                  key={d.id}
                  donation={d}
                  showClaimButton={user?.role !== 'donor'}
                  claimingId={claimingId}
                  onClaim={handleRequestDonation}
                  onViewDetails={setModalDonation}
                />
              ))}
            </div>
          )
        ) : (
          <div className="grid gap-5 lg:grid-cols-12">
            <div className={viewMode === 'map' ? 'lg:col-span-12' : 'lg:col-span-8'}>
              <FoodLoopMap
                donations={donations}
                ngos={ngos}
                center={mapCenter}
                zoom={mapZoom}
                userLocation={gpsCoords}
                selectedDonationId={selectedDonation?.id}
                selectedNgoId={selectedNgo?.id}
                onSelectDonation={handleSelectDonation}
                onSelectNgo={handleSelectNgo}
                routePolyline={route?.polyline}
                routeOrigin={
                  route
                    ? selectedDonation?.claimedBy?.coordinates ||
                      (isValidCoords(user?.coordinates) ? user.coordinates : referenceCoords)
                    : null
                }
                routeDestination={route ? selectedDonation?.coordinates : null}
                heightClass="h-[460px] lg:h-[580px]"
              />
            </div>

            {viewMode === 'split' && (
              <div className="hidden lg:block lg:col-span-4 space-y-4">
                {sidePanelContent}
              </div>
            )}
          </div>
        )}

        {/* Mobile Expandable Bottom Sheet for Selected Details */}
        {viewMode !== 'list' && (
          <div className="lg:hidden rounded-2xl border border-[#E5EAE3] bg-white shadow-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setMobileSheetOpen((p) => !p)}
              className="flex w-full items-center justify-between bg-[#EAF2E8]/70 px-4 py-3 text-xs font-bold text-[#103B2B]"
            >
              <span>
                {selectedDonation
                  ? `Selected: ${selectedDonation.foodName}`
                  : selectedNgo
                    ? `NGO: ${selectedNgo.organizationName}`
                    : 'Location Details & Route'}
              </span>
              {mobileSheetOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            </button>
            {mobileSheetOpen && <div className="p-3">{sidePanelContent}</div>}
          </div>
        )}
      </div>

      <DonationDetailModal
        donation={modalDonation}
        isOpen={Boolean(modalDonation)}
        onClose={() => setModalDonation(null)}
        showClaimAction={user?.role !== 'donor'}
        claiming={claimingId === modalDonation?.id}
        onClaim={handleRequestDonation}
      />
    </DashboardLayout>
  );
}
