import React, { useState } from 'react';

function App() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    age: '',
    contact: '',
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState({});

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });

    // Clear error for current field while typing
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: '',
      });
    }
  };

  // Validation function
  const validate = () => {
    const newErrors = {};

    // 1. Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (/\d/.test(formData.name)) {
      newErrors.name = 'Enter only characters (numbers not allowed)';
    } else if (!/^[A-Za-z\s]+$/.test(formData.name)) {
      newErrors.name = 'Enter only characters';
    }

    // 2. Email validation (must contain @ and .com)
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!formData.email.includes('@') || !formData.email.includes('.com')) {
      newErrors.email = "Enter a valid email format containing '@' and '.com'";
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        newErrors.email = 'Enter a valid email address';
      }
    }

    // 3. Age validation (only digits, 18 to 40)
    if (!formData.age.trim()) {
      newErrors.age = 'Age is required';
    } else if (!/^\d+$/.test(formData.age)) {
      newErrors.age = 'Age must contain only digits';
    } else {
      const ageNum = parseInt(formData.age, 10);
      if (ageNum < 18 || ageNum > 40) {
        newErrors.age = 'Age must be between 18 and 40';
      }
    }

    // 4. Contact validation (only digits, 10 digits)
    if (!formData.contact.trim()) {
      newErrors.contact = 'Contact is required';
    } else if (!/^\d+$/.test(formData.contact)) {
      newErrors.contact = 'Contact must contain only digits';
    } else if (formData.contact.length !== 10) {
      newErrors.contact = 'Contact must be exactly 10 digits';
    }

    // 5. Password validation (8 chars + Upper Case + Lower Case + special char + digits)
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else {
      const hasLength = formData.password.length >= 8;
      const hasUpper = /[A-Z]/.test(formData.password);
      const hasLower = /[a-z]/.test(formData.password);
      const hasDigit = /[0-9]/.test(formData.password);
      const hasSpecial = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(formData.password);

      if (!hasLength || !hasUpper || !hasLower || !hasDigit || !hasSpecial) {
        newErrors.password =
          'Password must have at least 8 characters, 1 Uppercase, 1 Lowercase, 1 Digit, and 1 Special character';
      }
    }

    // 6. Confirm Password validation
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Confirm Password is required';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    return newErrors;
  };

  // Form submit handler
  const handleSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      // Alert showing errors
      const errorList = Object.values(validationErrors).join('\n• ');
      alert('Please correct the following errors:\n• ' + errorList);
    } else {
      setErrors({});
      alert(
        `Form submitted successfully!\n\nName: ${formData.name}\nEmail: ${formData.email}\nAge: ${formData.age}\nContact: ${formData.contact}`
      );
      // Reset form
      setFormData({
        name: '',
        email: '',
        age: '',
        contact: '',
        password: '',
        confirmPassword: '',
      });
    }
  };

  return (
    <div className="container">
      <div className="form-box">
        <h2>Registration Form</h2>
        <p className="subtitle">Please fill all details correctly</p>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            {/* Name Field */}
            <div className="form-group">
              <label>Name:</label>
              <input
                type="text"
                name="name"
                placeholder="Enter your name"
                value={formData.name}
                onChange={handleChange}
                className={errors.name ? 'input-error' : ''}
              />
              {errors.name && <span className="error-text">{errors.name}</span>}
            </div>

            {/* Email Field */}
            <div className="form-group">
              <label>Email:</label>
              <input
                type="text"
                name="email"
                placeholder="Enter your email (e.g. name@gmail.com)"
                value={formData.email}
                onChange={handleChange}
                className={errors.email ? 'input-error' : ''}
              />
              {errors.email && <span className="error-text">{errors.email}</span>}
            </div>

            {/* Age Field */}
            <div className="form-group">
              <label>Age:</label>
              <input
                type="text"
                name="age"
                placeholder="Enter age (18 - 40)"
                value={formData.age}
                onChange={handleChange}
                className={errors.age ? 'input-error' : ''}
              />
              {errors.age && <span className="error-text">{errors.age}</span>}
            </div>

            {/* Contact Field */}
            <div className="form-group">
              <label>Contact:</label>
              <input
                type="text"
                name="contact"
                placeholder="Enter 10-digit mobile number"
                value={formData.contact}
                onChange={handleChange}
                maxLength={10}
                className={errors.contact ? 'input-error' : ''}
              />
              {errors.contact && <span className="error-text">{errors.contact}</span>}
            </div>

            {/* Password Field */}
            <div className="form-group">
              <label>Password:</label>
              <input
                type="password"
                name="password"
                placeholder="Enter password"
                value={formData.password}
                onChange={handleChange}
                className={errors.password ? 'input-error' : ''}
              />
              {errors.password && <span className="error-text">{errors.password}</span>}
            </div>

            {/* Confirm Password Field */}
            <div className="form-group">
              <label>Confirm Password:</label>
              <input
                type="password"
                name="confirmPassword"
                placeholder="Re-enter password"
                value={formData.confirmPassword}
                onChange={handleChange}
                className={errors.confirmPassword ? 'input-error' : ''}
              />
              {errors.confirmPassword && (
                <span className="error-text">{errors.confirmPassword}</span>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <button type="submit" className="submit-btn">
            Submit
          </button>
        </form>
      </div>
    </div>
  );
}

export default App;
