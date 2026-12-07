import * as addressService from "../services/address.services.js";

const handleControllerError = (res, error, next) => {
    if(error.statusCode) {
        return res.status(error.statusCode).json({
            success: false,
            message: error.message,
            code: error.code
        });
    };
    return next(error);
};

// Create new address
export const createAddress = async (req, res, next) => {
    try {

        const address = await addressService.addCustomerAddress(req.user.id, req.body)

        return res.status(201).json({
            success: true,
            message: "Address created successfully",
            data: address
        });

    } catch (error) {
        console.log("Error creating address in createAddress:", error);
        return handleControllerError(res, error, next);
    };
};

// Get customer addresses
export const getMyAddresses = async (req, res, next) => {
    try {
        const customerAddresses = await addressService.getCustomerAddresses(req.user.id)

        return res.status(200).json({
            success: true,
            message: "Addresses retrieved successfully",
            data: customerAddresses
        })
    } catch (error) {
        console.log("Error retrieving addresses in getMyAddresses:", error);
        return handleControllerError(res, error, next);
    }
}

//Delete customer address
export const deleteAddress = async (req, res, next) => {
    try {

        const deletedAddress = await addressService.removeCustomerAddress(req.user.id, req.params.id);

        return res.status(200).json({
            success: true,
            message: "Address deleted successfully"
        })
    } catch (error) {
        console.log("Error deleting address in deleteAddress:", error);
        return handleControllerError(res, error, next);
    }
}