import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { Colors } from '@/constants/Colors';
import { getApiErrorMessage } from '@/services/api';
import type { Student, StudentPayload } from '@/types';

const GENDERS = ['Male', 'Female', 'Other'] as const;

interface StudentFormProps {
  initialStudent?: Student | null;
  submitLabel: string;
  onSubmit: (payload: StudentPayload) => Promise<void>;
  onSuccess?: () => void;
}

export function StudentForm({
  initialStudent,
  submitLabel,
  onSubmit,
  onSuccess,
}: StudentFormProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<string>('Male');
  const [dateOfBirth, setDateOfBirth] = useState('2004-01-15');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [department, setDepartment] = useState('');
  const [academicYear, setAcademicYear] = useState('Year 1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    if (initialStudent) {
      setFirstName(initialStudent.first_name);
      setLastName(initialStudent.last_name);
      setRegistrationNumber(initialStudent.registration_number);
      setEmail(initialStudent.email);
      setGender(initialStudent.gender);
      setDateOfBirth(initialStudent.date_of_birth);
      setPhoneNumber(initialStudent.phone_number);
      setAddress(initialStudent.address);
      setDepartment(initialStudent.department);
      setAcademicYear(initialStudent.academic_year);
    } else {
      setFirstName('');
      setLastName('');
      setRegistrationNumber('');
      setEmail('');
      setGender('Male');
      setDateOfBirth('2004-01-15');
      setPhoneNumber('');
      setAddress('');
      setDepartment('');
      setAcademicYear('Year 1');
    }
  }, [initialStudent]);

  const handleSave = async () => {
    setError(null);
    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !registrationNumber.trim() ||
      !email.trim() ||
      !dateOfBirth.trim() ||
      !phoneNumber.trim() ||
      !address.trim() ||
      !department.trim() ||
      !academicYear.trim()
    ) {
      setError('Please fill in all required student fields.');
      return;
    }

    setLoading(true);
    try {
      await onSubmit({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        registration_number: registrationNumber.trim().toUpperCase(),
        email: email.trim().toLowerCase(),
        gender,
        date_of_birth: dateOfBirth.trim(),
        phone_number: phoneNumber.trim(),
        address: address.trim(),
        department: department.trim(),
        academic_year: academicYear.trim(),
      });
      onSuccess?.();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save student record.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {error ? <Text style={styles.errorBox}>{error}</Text> : null}

      <AppInput
        label="First Name"
        value={firstName}
        onChangeText={setFirstName}
        placeholder="John"
      />
      <AppInput
        label="Last Name"
        value={lastName}
        onChangeText={setLastName}
        placeholder="Doe"
      />
      <AppInput
        label="Registration Number"
        value={registrationNumber}
        onChangeText={setRegistrationNumber}
        autoCapitalize="characters"
        placeholder="REG-2026-001"
      />
      <AppInput
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        placeholder="student@university.edu"
      />

      <Text style={styles.fieldLabel}>Gender</Text>
      <View style={styles.chipRow}>
        {GENDERS.map((g) => (
          <TouchableOpacity
            key={g}
            style={[styles.chip, gender === g && styles.chipActive]}
            onPress={() => setGender(g)}>
            <Text style={[styles.chipText, gender === g && styles.chipTextActive]}>{g}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <AppInput
        label="Date of Birth (YYYY-MM-DD)"
        value={dateOfBirth}
        onChangeText={setDateOfBirth}
        placeholder="2004-05-15"
      />
      <AppInput
        label="Phone Number"
        value={phoneNumber}
        onChangeText={setPhoneNumber}
        keyboardType="phone-pad"
        placeholder="+250788123456"
      />
      <AppInput
        label="Address"
        value={address}
        onChangeText={setAddress}
        placeholder="KG 123 St, Kigali"
      />
      <AppInput
        label="Department"
        value={department}
        onChangeText={setDepartment}
        placeholder="Computer Science"
      />
      <AppInput
        label="Academic Year"
        value={academicYear}
        onChangeText={setAcademicYear}
        placeholder="Year 1"
      />

      <AppButton
        title={submitLabel}
        onPress={handleSave}
        loading={loading}
        style={{ marginTop: 8, marginBottom: 28 }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  errorBox: {
    backgroundColor: Colors.dangerLight,
    color: Colors.danger,
    padding: 12,
    borderRadius: 10,
    marginBottom: 14,
    fontSize: 13,
    fontWeight: '600',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    alignItems: 'center',
  },
  chipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  chipText: {
    color: Colors.textMuted,
    fontWeight: '600',
  },
  chipTextActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
});
