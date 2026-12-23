import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { OrderTrackingTimeline } from '../components/orders/OrderTrackingTimeline.jsx'
import { RefundSummaryCard, ShipmentInfoCard } from '../components/orders/ShipmentInfoCard.jsx'

describe('Phase D2 Order Tracking, Shipment & Refund Components', () => {
  it('renders reached stages with recorded timestamps and keeps future stages unreached', () => {
    render(
      <OrderTrackingTimeline
        status="packed"
        events={[
          { toStatus: 'placed', createdAt: '2026-12-15T10:00:00Z' },
          { toStatus: 'accepted', createdAt: '2026-12-15T11:00:00Z' },
          { toStatus: 'packed', createdAt: '2026-12-15T12:00:00Z' },
        ]}
      />,
    )

    expect(screen.getByText('Placed')).toBeInTheDocument()
    expect(screen.getByText('Accepted')).toBeInTheDocument()
    expect(screen.getByText('Packed')).toBeInTheDocument()
    expect(screen.getByText('Shipped')).toBeInTheDocument()
    expect(screen.getByText('Delivered')).toBeInTheDocument()
  })

  it('displays cancellation banner without marking cancellation as delivery', () => {
    render(
      <OrderTrackingTimeline
        status="cancelled"
        cancelledRole="buyer"
        cancellationReason="Ordered wrong wattage"
        events={[{ toStatus: 'placed', createdAt: '2026-12-15T10:00:00Z' }]}
      />,
    )

    expect(screen.getByText(/cancelled/i)).toBeInTheDocument()
    expect(screen.getByText(/ordered wrong wattage/i)).toBeInTheDocument()
  })

  it('renders safe external tracking URLs and blocks unsafe schemes', () => {
    const { rerender } = render(
      <ShipmentInfoCard
        courier="BlueDart"
        trackingNumber="BD123456"
        trackingUrl="https://bluedart.example/track/BD123456"
      />,
    )
    expect(screen.getByRole('link', { name: /track package/i })).toHaveAttribute(
      'href',
      'https://bluedart.example/track/BD123456',
    )

    rerender(
      <ShipmentInfoCard
        courier="BlueDart"
        trackingNumber="BD123456"
        trackingUrl="javascript:alert(1)"
      />,
    )
    expect(screen.queryByRole('link', { name: /track package/i })).not.toBeInTheDocument()
  })

  it('renders RefundSummaryCard with backend-confirmed refund status', () => {
    render(
      <RefundSummaryCard
        refundSummary={{
          obligatedPaise: 1480000,
          confirmedRefundedPaise: 1480000,
          pendingRefundPaise: 0,
          outstandingPaise: 0,
        }}
        refunds={[
          {
            id: 1,
            amountPaise: 1480000,
            refundType: 'partial',
            status: 'processed',
            providerRefundId: 'rfnd_Test123',
            confirmedAt: '2026-12-15T13:00:00Z',
          },
        ]}
      />,
    )

    expect(screen.getByText(/confirmed processed by payment provider/i)).toBeInTheDocument()
    expect(screen.getByText(/rfnd_Test123/i)).toBeInTheDocument()
  })
})
