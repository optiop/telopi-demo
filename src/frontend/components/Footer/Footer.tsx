// Copyright The OpenTelemetry Authors
// SPDX-License-Identifier: Apache-2.0

import * as S from './Footer.styled';
import SessionGateway from '../../gateways/Session.gateway';
import { CypressFields } from '../../utils/enums/CypressFields';
import PlatformFlag from '../PlatformFlag';
import useClientValue from '../../utils/hooks/useClientValue';

const { userId } = SessionGateway.getSession();

const Footer = () => {
  const sessionId = useClientValue(() => userId, '');
  // The page is made when the image is built. A year drawn then differs from the
  // browser's after New Year, and React reports that as an error on every visit.
  const currentYear = useClientValue(() => new Date().getFullYear().toString(), '');

  return (
    <S.Footer>
      <div>
        <p>This website is hosted for demo purpose only. It is not an actual shop.</p>
        <p>
          <span data-cy={CypressFields.SessionId}>session-id: {sessionId}</span>
        </p>
      </div>
      <p>
        @ {currentYear} OpenTelemetry (<a href="https://github.com/open-telemetry/opentelemetry-demo">Source Code</a>)
      </p>
      <PlatformFlag />
    </S.Footer>
  );
};

export default Footer;
