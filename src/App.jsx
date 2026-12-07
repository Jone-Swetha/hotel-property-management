
import { useState, useEffect } from "react";
import "./App.css";

function App() {

  // Hotel Details
  const [hotel, setHotel] = useState({
    property: "",
    name: "",
    country: "India",
    address: "",
    city: "",
    state: "",
    currency: "INR",
    timezone: "Asia/Kolkata",
    mobile: "",
    email: "",
    pincode: "",
    website: ""
  });

  // Room Details
  const [rooms, setRooms] = useState([
    {
      id: 1,
      name: "",
      numberOfRooms: "",
      maxGuests: "",
      rateType: "Rooms Only (EP)",
      rate: "",
      extraAdultRate: "",
      roomNumbers: ""
    }
  ]);

  // Registered Hotels
  const [hotels, setHotels] = useState([]);
  const [loadingHotels, setLoadingHotels] = useState(false);
  const [hotelError, setHotelError] = useState("");

  // Edit Mode
  const [editingHotelId, setEditingHotelId] = useState(null);

  // Fetch all hotels
  const fetchHotels = async () => {
    try {
      setLoadingHotels(true);
      setHotelError("");

      const response = await fetch(
        "http://localhost:5000/api/hotels"
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch hotels."
        );
      }

      setHotels(data);

    } catch (error) {
      console.error("Error fetching hotels:", error.message);
      setHotelError(error.message);

    } finally {
      setLoadingHotels(false);
    }
  };

  // Load hotels when page opens
  useEffect(() => {
    fetchHotels();
  }, []);

  // Reset form
  const resetForm = () => {
    setHotel({
      property: "",
      name: "",
      country: "India",
      address: "",
      city: "",
      state: "",
      currency: "INR",
      timezone: "Asia/Kolkata",
      mobile: "",
      email: "",
      pincode: "",
      website: ""
    });

    setRooms([
      {
        id: Date.now(),
        name: "",
        numberOfRooms: "",
        maxGuests: "",
        rateType: "Rooms Only (EP)",
        rate: "",
        extraAdultRate: "",
        roomNumbers: ""
      }
    ]);

    setEditingHotelId(null);
  };

  // Edit Hotel
  const handleEditHotel = async (id) => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/hotels/${id}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load hotel details."
        );
      }

      setHotel(data.hotelDetails);
      setRooms(data.roomDetails);
      setEditingHotelId(data.hotelDetails.id);

      // Scroll to registration form
      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });

    } catch (error) {
      console.error("Edit error:", error.message);
      alert(error.message);
    }
  };

  // Cancel Edit
  const handleCancelEdit = () => {
    resetForm();
    alert("Edit cancelled.");
  };

  // Handle Hotel Input Changes
  const handleHotelChange = (e) => {
    const { name, value } = e.target;

    setHotel((previousHotel) => ({
      ...previousHotel,
      [name]: value
    }));
  };

  // Handle Room Input Changes
  const handleRoomChange = (id, e) => {
    const { name, value } = e.target;

    setRooms((previousRooms) =>
      previousRooms.map((room) =>
        room.id === id
          ? { ...room, [name]: value }
          : room
      )
    );
  };

  // Add New Room
  const addRoom = () => {
    const newRoom = {
      id: Date.now(),
      name: "",
      numberOfRooms: "",
      maxGuests: "",
      rateType: "Rooms Only (EP)",
      rate: "",
      extraAdultRate: "",
      roomNumbers: ""
    };

    setRooms((previousRooms) => [
      ...previousRooms,
      newRoom
    ]);
  };

  // Remove Room
  const removeRoom = (id) => {
    setRooms((previousRooms) =>
      previousRooms.filter((room) => room.id !== id)
    );
  };

  // Save New Hotel or Update Existing Hotel
  const handleSubmit = async (e) => {
    e.preventDefault();

    const propertyData = {
      hotelDetails: hotel,
      roomDetails: rooms
    };

    try {
      const isEditing = editingHotelId !== null;

      const url = isEditing
        ? `http://localhost:5000/api/hotels/${editingHotelId}`
        : "http://localhost:5000/api/hotels";

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(propertyData)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to save hotel."
        );
      }

      alert(result.message);

      console.log("Response:", result);

      // Refresh registered hotels
      await fetchHotels();

      // Clear form after successful save/update
      resetForm();

    } catch (error) {
      console.error("Save/Update error:", error.message);
      alert(error.message);
    }
  };

  // Delete Hotel
  const handleDeleteHotel = async (id) => {

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this hotel and its room details?"
    );

    if (!confirmDelete) {
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/hotels/${id}`,
        {
          method: "DELETE"
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to delete hotel."
        );
      }

      alert(result.message);

      // If the deleted hotel is currently being edited,
      // clear the form
      if (editingHotelId === id) {
        resetForm();
      }

      // Refresh registered hotels
      await fetchHotels();

    } catch (error) {
      console.error("Delete error:", error.message);
      alert(error.message);
    }
  };

  return (
    <div className="page-container">

      {/* Page Header */}
      <div className="page-header">
        <h2>
          {editingHotelId
            ? "Edit Property"
            : "Onboard New Property"}
        </h2>
      </div>

      <form onSubmit={handleSubmit}>

        {/* HOTEL DETAILS SECTION */}
        <div className="section">

          <div className="section-header">
            <h3>Hotel Details</h3>

            <div className="action-buttons">

              <button
                type="submit"
                className="save-button"
              >
                {editingHotelId
                  ? "Update Hotel"
                  : "Save"}
              </button>

              {editingHotelId && (
                <button
                  type="button"
                  className="remove-button"
                  onClick={handleCancelEdit}
                >
                  Cancel Edit
                </button>
              )}

            </div>
          </div>

          <div className="hotel-grid">

            <div className="form-group">
              <label>Select Your Property :</label>
              <input
                type="text"
                name="property"
                value={hotel.property}
                onChange={handleHotelChange}
              />
            </div>

            <div className="form-group">
              <label>Name :</label>
              <div>
                <input
                  type="text"
                  name="name"
                  value={hotel.name}
                  onChange={handleHotelChange}
                  required
                />
                <small>* Display name of the hotel</small>
              </div>
            </div>

            <div className="form-group">
              <label>Country :</label>
              <select
                name="country"
                value={hotel.country}
                onChange={handleHotelChange}
              >
                <option value="India">India - (IN)</option>
                <option value="USA">USA</option>
                <option value="UK">United Kingdom</option>
                <option value="Australia">Australia</option>
                <option value="Canada">Canada</option>
              </select>
            </div>

            <div className="form-group">
              <label>Address :</label>
              <textarea
                name="address"
                value={hotel.address}
                onChange={handleHotelChange}
              />
            </div>

            <div className="form-group">
              <label>City :</label>
              <input
                type="text"
                name="city"
                value={hotel.city}
                onChange={handleHotelChange}
              />
            </div>

            <div className="form-group">
              <label>State :</label>
              <input
                type="text"
                name="state"
                value={hotel.state}
                onChange={handleHotelChange}
              />
            </div>

            <div className="form-group">
              <label>Currency :</label>
              <select
                name="currency"
                value={hotel.currency}
                onChange={handleHotelChange}
              >
                <option value="INR">INR - Indian Rupee (₹)</option>
                <option value="USD">USD - US Dollar ($)</option>
                <option value="GBP">GBP - British Pound (£)</option>
                <option value="EUR">EUR - Euro (€)</option>
              </select>
            </div>

            <div className="form-group">
              <label>Timezones :</label>
              <select
                name="timezone"
                value={hotel.timezone}
                onChange={handleHotelChange}
              >
                <option value="Asia/Kolkata">Asia/Kolkata</option>
                <option value="Europe/London">Europe/London</option>
                <option value="America/New_York">America/New_York</option>
                <option value="Asia/Dubai">Asia/Dubai</option>
              </select>
            </div>

            <div className="form-group">
              <label>Mobile :</label>
              <input
                type="tel"
                name="mobile"
                value={hotel.mobile}
                onChange={handleHotelChange}
              />
            </div>

            <div className="form-group">
              <label>Email :</label>
              <input
                type="email"
                name="email"
                value={hotel.email}
                onChange={handleHotelChange}
              />
            </div>

            <div className="form-group">
              <label>Pin Code :</label>
              <input
                type="text"
                name="pincode"
                value={hotel.pincode}
                onChange={handleHotelChange}
              />
            </div>

            <div className="form-group">
              <label>Website :</label>
              <input
                type="url"
                name="website"
                value={hotel.website}
                onChange={handleHotelChange}
              />
            </div>

          </div>
        </div>

        {/* ROOM DETAILS SECTION */}
        <div className="section room-section">

          <div className="section-header">
            <h3>Room Details</h3>
          </div>

          <div className="table-wrapper">

            <table>

              <thead>
                <tr>
                  <th>Name <span>*</span></th>
                  <th>No of Rooms <span>*</span></th>
                  <th>Max Guests (per room) <span>*</span></th>
                  <th>Rate Type (Meal Plan)</th>
                  <th>Rate <span>*</span></th>
                  <th>Extra Adult Rate</th>
                  <th>Room Numbers</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>

                {rooms.map((room) => (

                  <tr key={room.id}>

                    <td data-label="Name">
                      <input
                        type="text"
                        name="name"
                        placeholder="e.g. Deluxe"
                        value={room.name}
                        onChange={(e) =>
                          handleRoomChange(room.id, e)
                        }
                        required
                      />
                    </td>

                    <td data-label="No of Rooms">
                      <input
                        type="number"
                        name="numberOfRooms"
                        min="1"
                        placeholder="e.g. 5"
                        value={room.numberOfRooms}
                        onChange={(e) =>
                          handleRoomChange(room.id, e)
                        }
                        required
                      />
                    </td>

                    <td data-label="Max Guests (per room)">
                      <input
                        type="number"
                        name="maxGuests"
                        min="1"
                        placeholder="e.g. 2"
                        value={room.maxGuests}
                        onChange={(e) =>
                          handleRoomChange(room.id, e)
                        }
                        required
                      />
                    </td>

                    <td data-label="Rate Type (Meal Plan)">
                      <select
                        name="rateType"
                        value={room.rateType}
                        onChange={(e) =>
                          handleRoomChange(room.id, e)
                        }
                      >
                        <option>Rooms Only (EP)</option>
                        <option>Bed and Breakfast (CP)</option>
                        <option>Half Board (MAP)</option>
                        <option>Full Board (AP)</option>
                      </select>
                    </td>

                    <td data-label="Rate">
                      <input
                        type="number"
                        name="rate"
                        min="0"
                        placeholder="e.g. 1500"
                        value={room.rate}
                        onChange={(e) =>
                          handleRoomChange(room.id, e)
                        }
                        required
                      />
                    </td>

                    <td data-label="Extra Adult Rate">
                      <input
                        type="number"
                        name="extraAdultRate"
                        min="0"
                        placeholder="e.g. 500"
                        value={room.extraAdultRate}
                        onChange={(e) =>
                          handleRoomChange(room.id, e)
                        }
                      />
                    </td>

                    <td data-label="Room Numbers">
                      <input
                        type="text"
                        name="roomNumbers"
                        placeholder="e.g. 101-105"
                        value={room.roomNumbers}
                        onChange={(e) =>
                          handleRoomChange(room.id, e)
                        }
                      />
                    </td>

                    <td data-label="Action">
                      <div className="action-buttons">

                        <button
                          type="button"
                          className="add-button"
                          onClick={addRoom}
                          title="Add Room"
                        >
                          +
                        </button>

                        {rooms.length > 1 && (
                          <button
                            type="button"
                            className="remove-button"
                            onClick={() =>
                              removeRoom(room.id)
                            }
                            title="Remove Room"
                          >
                            -
                          </button>
                        )}

                      </div>
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>
        </div>

      </form>

      {/* REGISTERED HOTELS SECTION */}
      <section className="registered-hotels">

        <h2>Registered Hotels</h2>

        {loadingHotels && (
          <p>Loading hotels...</p>
        )}

        {hotelError && (
          <p className="error-message">
            {hotelError}
          </p>
        )}

        {!loadingHotels &&
          !hotelError &&
          hotels.length === 0 && (
            <p>No hotels registered yet.</p>
          )}

        {hotels.length > 0 && (

          <div className="hotel-table-container">

            <table className="hotel-table">

              <thead>
                <tr>
                  <th>Hotel Name</th>
                  <th>City</th>
                  <th>Country</th>
                  <th>Mobile</th>
                  <th>Email</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>

                {hotels.map((hotel) => (

                  <tr key={hotel.id}>

                    <td data-label="Hotel Name">
                      {hotel.name}
                    </td>

                    <td data-label="City">
                      {hotel.city}
                    </td>

                    <td data-label="Country">
                      {hotel.country}
                    </td>

                    <td data-label="Mobile">
                      {hotel.mobile}
                    </td>

                    <td data-label="Email">
                      {hotel.email}
                    </td>

                    <td data-label="Action">

                      <div className="action-buttons">

                        <button
                          type="button"
                          className="edit-button"
                          onClick={() =>
                            handleEditHotel(hotel.id)
                          }
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="delete-button"
                          onClick={() =>
                            handleDeleteHotel(hotel.id)
                          }
                        >
                          Delete
                        </button>

                      </div>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>
        )}

      </section>

    </div>
  );
}

export default App;
