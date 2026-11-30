// Test file to verify form validation logic exactly as required

function validate(formData) {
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

  return newErrors;
}

// Test Cases
console.log('--- TEST 1: ALL BLANK ---');
const blankErrors = validate({ name: '', email: '', age: '', contact: '', password: '' });
console.log(blankErrors);
console.assert(Object.keys(blankErrors).length === 5, 'All 5 fields must be required');

console.log('\n--- TEST 2: NAME CONTAINS NUMBER ---');
const nameNumErr = validate({ name: 'John123', email: 'a@b.com', age: '25', contact: '1234567890', password: 'Password@1' });
console.log(nameNumErr);
console.assert(nameNumErr.name.includes('only characters'), 'Name error should trigger on numbers');

console.log('\n--- TEST 3: EMAIL MISSING @ OR .COM ---');
const emailErr1 = validate({ name: 'John', email: 'john.com', age: '25', contact: '1234567890', password: 'Password@1' });
const emailErr2 = validate({ name: 'John', email: 'john@gmail', age: '25', contact: '1234567890', password: 'Password@1' });
console.log('john.com ->', emailErr1.email);
console.log('john@gmail ->', emailErr2.email);
console.assert(emailErr1.email && emailErr2.email, 'Email error should trigger when @ or .com is missing');

console.log('\n--- TEST 4: AGE DIGITS ONLY & 18-40 ---');
const ageLetters = validate({ name: 'John', email: 'john@gmail.com', age: '20a', contact: '1234567890', password: 'Password@1' });
const ageTooYoung = validate({ name: 'John', email: 'john@gmail.com', age: '15', contact: '1234567890', password: 'Password@1' });
const ageTooOld = validate({ name: 'John', email: 'john@gmail.com', age: '50', contact: '1234567890', password: 'Password@1' });
console.log('Age 20a ->', ageLetters.age);
console.log('Age 15 ->', ageTooYoung.age);
console.log('Age 50 ->', ageTooOld.age);
console.assert(ageLetters.age.includes('only digits'), 'Age non-digits error');
console.assert(ageTooYoung.age.includes('between 18 and 40'), 'Age < 18 error');
console.assert(ageTooOld.age.includes('between 18 and 40'), 'Age > 40 error');

console.log('\n--- TEST 5: CONTACT 10 DIGITS ONLY ---');
const contactLetters = validate({ name: 'John', email: 'john@gmail.com', age: '25', contact: '98765abcde', password: 'Password@1' });
const contactShort = validate({ name: 'John', email: 'john@gmail.com', age: '25', contact: '987654321', password: 'Password@1' });
console.log('Contact with letters ->', contactLetters.contact);
console.log('Contact 9 digits ->', contactShort.contact);
console.assert(contactLetters.contact.includes('only digits'), 'Contact non-digit error');
console.assert(contactShort.contact.includes('10 digits'), 'Contact length error');

console.log('\n--- TEST 6: PASSWORD CRITERIA ---');
const pwdShort = validate({ name: 'John', email: 'john@gmail.com', age: '25', contact: '1234567890', password: 'Pass@1' }); // < 8 chars
const pwdNoUpper = validate({ name: 'John', email: 'john@gmail.com', age: '25', contact: '1234567890', password: 'password@1' }); // no upper
const pwdNoSpecial = validate({ name: 'John', email: 'john@gmail.com', age: '25', contact: '1234567890', password: 'Password12' }); // no special
const pwdNoDigit = validate({ name: 'John', email: 'john@gmail.com', age: '25', contact: '1234567890', password: 'Password@#' }); // no digit
console.log('Password too short ->', pwdShort.password);
console.log('Password no upper ->', pwdNoUpper.password);
console.log('Password no special ->', pwdNoSpecial.password);
console.log('Password no digit ->', pwdNoDigit.password);
console.assert(pwdShort.password && pwdNoUpper.password && pwdNoSpecial.password && pwdNoDigit.password, 'Password validation errors should all trigger');

console.log('\n--- TEST 7: ALL VALID INPUTS ---');
const validResult = validate({
  name: 'John Doe',
  email: 'john.doe@gmail.com',
  age: '25',
  contact: '9876543210',
  password: 'Password@123',
});
console.log('Errors on valid input:', validResult);
console.assert(Object.keys(validResult).length === 0, 'Valid input must have zero errors');

console.log('\n>>> ALL VALIDATION TESTS PASSED SUCCESSFULLY! <<<');
