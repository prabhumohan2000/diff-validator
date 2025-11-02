import styled from 'styled-components';

export const AppLayoutContainer = styled.div``;

export const AppLayoutHeader = styled.header<{ $dark?: boolean }>`
  background: ${({ $dark }) => $dark ? 'linear-gradient(90deg, #0b1220 0%, #1f2937 100%)' : 'linear-gradient(90deg, #0f8554 0%, #86efac 100%)'};
  padding: 24px;
  display: flex;
  flex-direction: column;
  @media (max-width: 768px) {
    padding: 16px;
  }
`;

export const HeaderTop = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  @media (max-width: 768px) {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }
`;

export const LogoSection = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  @media (max-width: 768px) {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
`;

export const Logo = styled.div`
  background: white;
  border-radius: 8px;
  padding: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  :root[data-theme='dark'] & {
    background: rgba(255,255,255,0.08);
    color: #fff;
  }
`;

export const LogoIcon = styled.div`
  color: #059669;
  font-size: 24px;
`;

export const HeaderContent = styled.div`
  display: flex;
  flex-direction: column;
  color: white;
`;

export const HeaderTitle = styled.h1`
  font-size: 24px;
  font-weight: 600;
  margin: 0;
  color: white;
  @media (max-width: 768px) {
    font-size: 20px;
  }
`;

export const HeaderSubtitle = styled.p`
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
  margin: 4px 0 0 0;
  @media (max-width: 768px) {
    font-size: 13px;
  }
`;

export const HeaderNotice = styled.div`
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.95);
  font-size: 14px;
`;


export const ClearButton = styled.button`
  padding: 8px 16px;
  background: linear-gradient(90deg, #059669 0%, #34d399 100%);
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  color: white;
  display: flex;
  align-items: center;
  gap: 8px;

  &:hover {
    filter: brightness(0.95);
  }

  &::before {
    content: "↺";
    font-size: 16px;
  }
  @media (max-width: 768px) {
    align-self: flex-start;
  }
`;
