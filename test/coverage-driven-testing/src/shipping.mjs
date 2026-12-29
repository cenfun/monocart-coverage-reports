export function shippingFee(subtotalCents) {
    if (subtotalCents >= 5000) {
        return 0;
    }
    return 500;
}
