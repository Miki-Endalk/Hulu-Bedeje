import * as addressRepository from "../repositories/address.repository.js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const createAppError = (message, statusCode, code) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
};

//Return address info except for userId
const toPublicAddress = ({ userId, ...publicFields }) => publicFields;

// Create new address for the customer
export const addCustomerAddress = async (userId, payload) => {
    const { subCity, neighborhood, description, latitude, longitude } = payload;

    if (
        !subCity?.trim() ||
        !neighborhood?.trim() ||
        !description?.trim() ||
        latitude === undefined ||
        latitude === null ||
        longitude === undefined ||
        longitude === null
    ) {
        throw createAppError(
            "subCity, neighborhood, description, latitude, and longitude are required.",
            400,
            "VALIDATION_ERROR"
        );
    };

    const lat = Number(latitude);
    const lng = Number(longitude);

    if(!Number.isFinite(lat) || lat < -90 || lat > 90) {
        throw createAppError(
            "latitude must be a valid number between -90 and 90.",
            400,
            "INVALID_COORDINATES"
        )
    }

    if(!Number.isFinite(lng) || lng < -180 || lng > 180) {

        throw createAppError(
            "longitude must be a valid number between -180 and 180.",
            400,
            "INVALID_COORDINATES"
        )
    }

    const createdAddress = await addressRepository.createAddress({
        userId,
        subCity: subCity.trim(),
        neighborhood: neighborhood.trim(),
        description: description.trim(),
        latitude: lat,
        longitude: lng
    });

    const response = toPublicAddress(createdAddress)

    return response;
};

// Retrieve all customer's addresses
export const getCustomerAddresses = async (userId) => {
    const addresses = await addressRepository.findAddressesByUserId(userId);
    return addresses.map(toPublicAddress);
}

//Soft delete the user's address
export const removeCustomerAddress = async (userId, addressId) => {
    if (!UUID_REGEX.test(addressId)) {
        throw createAppError(
            "Invalid address ID format.", 
            400, 
            "INVALID_ID"
        );
    };

    const deletedAddress = await addressRepository.softDeleteAddress(addressId, userId);

    if(!deletedAddress) {
        throw createAppError(
            "Address not found or you do not have permission to delete it.",
            404,
            "ADDRESS_NOT_FOUND"
        );
    };
};